<?php

namespace App\Http\Controllers;

use App\Support\LegalPages;
use Illuminate\Http\JsonResponse;

/** Public read of the Privacy Policy and Terms of Service. */
class LegalPageController extends Controller
{
    public function show(string $page): JsonResponse
    {
        abort_unless(in_array($page, LegalPages::KEYS, true), 404);

        return response()->json(['data' => LegalPages::get($page)]);
    }
}
