<?php

namespace App\Support;

use App\Models\Setting;

/**
 * Privacy Policy and Terms of Service. The text is stored in the settings table
 * so the admin can edit it; the defaults below are used until it is saved.
 *
 * Body format: paragraphs separated by a blank line. A block starting with
 * "## " is a heading, and a block whose lines start with "- " is a list.
 */
final class LegalPages
{
    public const KEYS = ['privacy', 'terms'];

    public static function defaults(): array
    {
        return [
            'privacy' => [
                'title' => 'Privacy Policy',
                'body' => <<<'TXT'
Magic Frames is a photography studio. This policy explains how the album website at album.magicframes.co.in handles personal information.

## Information we collect

- Details you send us: your name, phone number, email address and messages in enquiry forms, and comments you leave on an album.
- Album access: the password you enter to open an album. It is checked on our server, and an access token for that album is kept in your browser.
- Usage data: pages viewed, photos viewed and downloads, counted per album for the studio's analytics.
- Photos and films: when you open an album, the website reads the folders that the studio has shared with our Google account, so the photos and films can be shown to you.

## How we use Google data

Our use of information received from Google APIs follows the Google API Services User Data Policy, including the Limited Use requirements. We access Google Drive only to show the photos and films the studio has chosen for an album. We do not sell Google user data, use it for advertising, or share it, except as needed to provide the service or as required by law. Thumbnail copies are cached on our server for speed and are refreshed or removed when the source changes.

## How we use your information

- To show albums and let you view, download, favourite, comment on and enquire about photos.
- To reply to an enquiry you sent us.
- To keep the service secure and prevent misuse.

## Sharing

Enquiries are passed to the studio's customer management system so the studio can reply to you. We use hosting and service providers to run the website, and Google services to store and show photos. We do not sell your personal information.

## Retention

Enquiries, comments and album analytics are kept while the album is active and for as long as needed to run the business. You can ask us to delete your information (see Contact below).

## Cookies and local storage

We store album access tokens and basic display preferences in your browser. We do not use third-party advertising cookies.

## Children

The service is not directed at children under 13.

## Changes

We may update this policy. The date shown on this page is the date of the last change.

## Contact

For privacy questions or deletion requests, contact Magic Frames through the details on magicframes.co.in.
TXT,
            ],
            'terms' => [
                'title' => 'Terms of Service',
                'body' => <<<'TXT'
These terms apply to the album website at album.magicframes.co.in, run by Magic Frames.

## Using the service

The album website lets invited clients view, download and comment on photos and films from their event. Opening an album requires the password given to you by the studio.

## Passwords and access

Keep your album password private, and share it only with the people you have invited to the album.

## Photos, films and downloads

Photos and films remain the property of Magic Frames or the client, as agreed in your booking. Downloads are available only where the studio has enabled them. Do not sell, republish or alter photos or films without written permission from the studio.

## Acceptable use

Do not try to open albums you are not authorised to view, scrape or overload the website, or post unlawful or abusive content in comments or enquiries.

## Availability

We work to keep the service running, but it may be interrupted for maintenance or by third-party services, including Google Drive. We are not responsible for losses caused by such interruptions.

## Liability

To the extent the law allows, Magic Frames is not liable for indirect or consequential losses arising from the use of this website.

## Changes

We may update these terms. Continuing to use the website after a change means you accept the updated terms.

## Governing law

These terms are governed by the laws of India. Any dispute is subject to the courts where the studio is based.

## Contact

For questions about these terms, contact Magic Frames through the details on magicframes.co.in.
TXT,
            ],
        ];
    }

    /** The saved (or default) title, body and last-updated time for one page. */
    public static function get(string $page): array
    {
        $default = self::defaults()[$page];

        return [
            'key' => $page,
            'title' => Setting::get("legal_{$page}_title") ?: $default['title'],
            'body' => Setting::get("legal_{$page}_body") ?: $default['body'],
            'updated_at' => Setting::get("legal_{$page}_updated_at"),
        ];
    }

    public static function save(string $page, string $title, string $body): array
    {
        Setting::put("legal_{$page}_title", $title);
        Setting::put("legal_{$page}_body", $body);
        Setting::put("legal_{$page}_updated_at", now()->toIso8601String());

        return self::get($page);
    }
}
