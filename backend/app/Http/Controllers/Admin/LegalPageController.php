<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Support\LegalPages;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Admin editing of the Privacy Policy and Terms of Service. */
class LegalPageController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json([
            'data' => [LegalPages::get('privacy'), LegalPages::get('terms')],
        ]);
    }

    public function update(Request $request, string $page): JsonResponse
    {
        abort_unless(in_array($page, LegalPages::KEYS, true), 404);

        $data = $request->validate([
            'title' => ['required', 'string', 'max:200'],
            'body' => ['required', 'string', 'max:60000'],
        ]);

        return response()->json([
            'message' => 'Page saved.',
            'data' => LegalPages::save($page, trim($data['title']), trim($data['body'])),
        ]);
    }
}
