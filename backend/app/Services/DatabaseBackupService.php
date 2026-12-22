<?php

namespace App\Services;

use Illuminate\Support\Facades\DB;

/**
 * Writes a SQL dump of the application database (MySQL only).
 *
 * The dump holds the table structure and every row, so it includes password
 * hashes. Tables that only store live login sessions or tokens are skipped,
 * since restoring them would not help and they are sensitive.
 */
class DatabaseBackupService
{
    private const SKIPPED_TABLES = [
        'personal_access_tokens',
        'sessions',
        'cache',
        'cache_locks',
        'password_reset_tokens',
        'jobs',
        'failed_jobs',
        'job_batches',
    ];

    /**
     * @throws \RuntimeException when the database driver is not MySQL.
     */
    public function dumpTo(string $path): void
    {
        $connection = DB::connection();

        if ($connection->getDriverName() !== 'mysql') {
            throw new \RuntimeException('Database backup is only available on MySQL.');
        }

        $pdo = $connection->getPdo();
        $handle = fopen($path, 'wb');

        if ($handle === false) {
            throw new \RuntimeException('Could not open the backup file for writing.');
        }

        try {
            fwrite($handle, "-- Magic Frames database backup\n");
            fwrite($handle, '-- Created: '.now()->toDateTimeString()."\n\n");
            fwrite($handle, "SET FOREIGN_KEY_CHECKS=0;\n\n");

            foreach ($this->tableNames() as $table) {
                if (in_array($table, self::SKIPPED_TABLES, true)) {
                    continue;
                }

                $create = (array) DB::selectOne('SHOW CREATE TABLE `'.$this->quoteIdentifier($table).'`');
                $ddl = array_values($create)[1] ?? null;

                if ($ddl === null) {
                    continue;
                }

                fwrite($handle, "DROP TABLE IF EXISTS `".$this->quoteIdentifier($table)."`;\n");
                fwrite($handle, $ddl.";\n\n");

                foreach (DB::table($table)->cursor() as $row) {
                    fwrite($handle, $this->insertStatement($table, (array) $row, $pdo)."\n");
                }

                fwrite($handle, "\n");
            }

            fwrite($handle, "SET FOREIGN_KEY_CHECKS=1;\n");
        } finally {
            fclose($handle);
        }
    }

    /** @return list<string> */
    private function tableNames(): array
    {
        return array_map(
            static fn ($row) => array_values((array) $row)[0],
            DB::select('SHOW TABLES'),
        );
    }

    /** @param array<string, mixed> $row */
    private function insertStatement(string $table, array $row, \PDO $pdo): string
    {
        $columns = implode(', ', array_map(
            fn (string $c) => '`'.$this->quoteIdentifier($c).'`',
            array_keys($row),
        ));

        $values = implode(', ', array_map(fn ($v) => $this->sqlValue($v, $pdo), array_values($row)));

        return "INSERT INTO `{$this->quoteIdentifier($table)}` ({$columns}) VALUES ({$values});";
    }

    private function sqlValue(mixed $value, \PDO $pdo): string
    {
        if ($value === null) {
            return 'NULL';
        }

        if (is_bool($value)) {
            return $value ? '1' : '0';
        }

        if (is_int($value) || is_float($value)) {
            return (string) $value;
        }

        $string = (string) $value;

        // Binary columns: store as hex literal so no bytes are lost.
        if (! mb_check_encoding($string, 'UTF-8')) {
            return '0x'.bin2hex($string);
        }

        return $pdo->quote($string);
    }

    private function quoteIdentifier(string $name): string
    {
        return str_replace('`', '``', $name);
    }
}
