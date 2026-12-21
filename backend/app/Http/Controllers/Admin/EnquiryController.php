<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Jobs\ForwardEnquiryToCrn;
use App\Models\Enquiry;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Admin view of enquiries across all albums, with CRM status and retry. */
class EnquiryController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $data = $request->validate([
            'album_id' => ['nullable', 'integer'],
            'status' => ['nullable', 'in:sent,failed,pending'],
            'q' => ['nullable', 'string', 'max:120'],
            'page' => ['nullable', 'integer', 'min:1'],
        ]);

        $query = Enquiry::query()->with('album:id,slug,client_name,title')->orderByDesc('created_at');

        if (! empty($data['album_id'])) {
            $query->where('album_id', $data['album_id']);
        }
        if (! empty($data['status'])) {
            $data['status'] === 'pending'
                ? $query->where(fn ($q) => $q->whereNull('crn_status')->orWhere('crn_status', 'pending'))
                : $query->where('crn_status', $data['status']);
        }
        if (! empty($data['q'])) {
            $term = '%'.addcslashes($data['q'], '%_\\').'%';
            $query->where(fn ($q) => $q->where('name', 'like', $term)
                ->orWhere('phone', 'like', $term)
                ->orWhere('email', 'like', $term)
                ->orWhere('message', 'like', $term));
        }

        $page = $query->paginate(25);

        return response()->json([
            'data' => $page->getCollection()->map(fn (Enquiry $e) => [
                'id' => $e->id,
                'name' => $e->name,
                'phone' => $e->phone,
                'email' => $e->email,
                'message' => $e->message,
                'crn_status' => $e->crn_status ?? 'pending',
                'created_at' => optional($e->created_at)->toIso8601String(),
                'album' => $e->album ? [
                    'id' => $e->album->id,
                    'slug' => $e->album->slug,
                    'client_name' => $e->album->client_name,
                    'title' => $e->album->title,
                ] : null,
            ])->values(),
            'meta' => [
                'current_page' => $page->currentPage(),
                'last_page' => $page->lastPage(),
                'total' => $page->total(),
            ],
        ]);
    }

    /** Delete one enquiry. Only the studio's copy is removed; the CRM lead is not touched. */
    public function destroy(Enquiry $enquiry): JsonResponse
    {
        $enquiry->delete();

        return response()->json(['message' => 'Enquiry deleted.']);
    }

    /** Send a failed or pending enquiry to the CRM again. */
    public function retryCrm(Enquiry $enquiry): JsonResponse
    {
        ForwardEnquiryToCrn::dispatch($enquiry->id);

        return response()->json(['message' => 'Sent to CRM again.']);
    }
}
