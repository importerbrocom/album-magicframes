<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Mailgun, Postmark, AWS and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'token' => env('POSTMARK_TOKEN'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'resend' => [
        'key' => env('RESEND_KEY'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

    'google_drive' => [
        // api_key | oauth
        'auth_mode' => env('GOOGLE_DRIVE_AUTH_MODE', 'api_key'),
        'api_key' => env('GOOGLE_DRIVE_API_KEY'),
        'client_id' => env('GOOGLE_CLIENT_ID'),
        'client_secret' => env('GOOGLE_CLIENT_SECRET'),
        'redirect_uri' => env('GOOGLE_REDIRECT_URI'),
        'refresh_token' => env('GOOGLE_REFRESH_TOKEN'),
        // Demo fallback for local UI development when no credentials exist.
        'demo_mode' => env('DRIVE_DEMO_MODE', false),
    ],

    // "Continue with Google" for the admin/staff login. Uses only the
    // openid/email/profile scopes. The Google account email must match an
    // existing active user; no accounts are created automatically.
    'google_login' => [
        'client_id' => env('GOOGLE_LOGIN_CLIENT_ID', env('GOOGLE_CLIENT_ID')),
        'client_secret' => env('GOOGLE_LOGIN_CLIENT_SECRET', env('GOOGLE_CLIENT_SECRET')),
        'redirect_uri' => env('GOOGLE_LOGIN_REDIRECT_URI'),
    ],

    'album' => [
        'public_base_url' => env('ALBUM_PUBLIC_BASE_URL', env('FRONTEND_URL', 'http://localhost:5173')),
        'token_secret' => env('ALBUM_TOKEN_SECRET'),
        'token_ttl_hours' => (int) env('ALBUM_TOKEN_TTL_HOURS', 24),
        // Global default Google review link (per-album value overrides this).
        'google_review_url' => env('GOOGLE_REVIEW_URL'),
    ],

    // External CRN (CRM) lead-intake integration for album enquiries.
    // Points at the Leads API on https://magic.nokkoo.in (POST /api/leads).
    'crn' => [
        'endpoint' => env('CRN_ENDPOINT'),            // e.g. https://crm.magicframes.co.in/integrations/website/leads
        'mode' => env('CRN_MODE', 'leads'),           // 'leads' (generic) or 'website' (CRM website contact-form endpoint)
        'method' => env('CRN_METHOD', 'POST'),
        'as_form' => env('CRN_AS_FORM', false),       // send form-encoded instead of JSON
        'source' => env('CRN_SOURCE', 'website'),     // must match the Leads source enum
        'event_type' => env('CRN_EVENT_TYPE', 'Enquiry'), // default event for the lead
        'token' => env('CRN_TOKEN'),                  // shared-secret token for the API
        'token_header' => env('CRN_TOKEN_HEADER', 'Authorization'),
        'token_prefix' => env('CRN_TOKEN_PREFIX', 'Bearer '),
        // Map our field names -> CRN's expected names (override individually
        // via CRN_FIELD_* env if the CRN uses different keys).
        'field_map' => [
            'name' => env('CRN_FIELD_NAME', 'name'),
            'phone' => env('CRN_FIELD_PHONE', 'phone'),
            'email' => env('CRN_FIELD_EMAIL', 'email'),
            'notes' => env('CRN_FIELD_NOTES', 'notes'),
            'source' => env('CRN_FIELD_SOURCE', 'source'),
            'event_type' => env('CRN_FIELD_EVENT_TYPE', 'event_type'),
        ],
    ],

];
