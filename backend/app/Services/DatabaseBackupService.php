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

    /**
     * Run a SQL backup file against the current database. This replaces the data
     * the file has tables for. The file may only contain table and row statements:
     * anything that switches database, creates or changes users, grants rights or
     * reads or writes server files is rejected before any statement runs.
     *
     * @throws \RuntimeException when the file is not an acceptable backup.
     */
    public function restoreFrom(string $path): void
    {
        $connection = DB::connection();

        if ($connection->getDriverName() !== 'mysql') {
            throw new \RuntimeException('Database restore is only available on MySQL.');
        }

        $sql = file_get_contents($path);

        if ($sql === false || trim($sql) === '') {
            throw new \RuntimeException('The backup file is empty.');
        }

        if (! preg_match('/\b(INSERT\s+INTO|CREATE\s+TABLE)\b/i', $sql)) {
            throw new \RuntimeException('This file does not look like a database backup.');
        }

        // Statements that leave this database or touch accounts, rights or server files.
        $forbidden = '/^\s*(USE|CREATE\s+DATABASE|DROP\s+DATABASE|ALTER\s+DATABASE|CREATE\s+USER|DROP\s+USER|ALTER\s+USER|RENAME\s+USER|GRANT|REVOKE|SET\s+PASSWORD|SOURCE|SYSTEM|LOAD\s+DATA|SELECT\s+.*\bINTO\s+(OUTFILE|DUMPFILE)|INSTALL\s+PLUGIN|UNINSTALL\s+PLUGIN|CREATE\s+TRIGGER|CREATE\s+DEFINER|CREATE\s+EVENT)\b/im';

        if (preg_match($forbidden, $sql, $m)) {
            throw new \RuntimeException('The file contains a statement that is not allowed in a backup ('.trim($m[1]).').');
        }

        $connection->unprepared($sql);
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
