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
Magic Frames (MF Productions) is a photography studio in India. This policy explains what information the album website at album.magicframes.co.in collects, how we use it, who receives it, and your choices.

## Information we collect

Information you give us:
- Enquiry forms: your name, phone number, email address and message.
- Comments: the name and message you post on an album.
- Album password: the password you enter to open an album is checked on our server. After it is accepted, a time-limited access token for that album is stored in your browser.

Information from Google Drive:
- The studio connects its Google account to the website. The website reads the wedding and event folders that the studio shares with that account, using read-only access (the Google scope https://www.googleapis.com/auth/drive.readonly).
- From those folders we read the folder structure, the names of photos and videos, and the image and video files needed to show them to you.
- The studio's Google connection is kept as a secure token in the server configuration. It is not part of the website code and is not shown to visitors.

Usage information:
- Album views, photo views, and downloads, counted per album for the studio's analytics.
- Technical information such as IP address and browser type, kept in server logs for security and troubleshooting.

## How we use Google user data

- We use Google Drive data only to show albums to the people the studio invites: listing events, displaying thumbnails and previews, playing films, and providing full-size viewing and downloads the studio has enabled.
- We do not use Google user data for advertising or to build advertising profiles.
- We do not sell Google user data, and we do not transfer it to third parties except to run the service, to comply with the law, or with your consent.
- Thumbnail and preview copies are stored on our server to load pages faster. They are refreshed when the original changes, and removed when the photo is removed from the album.

Magic Frames' use and transfer of information received from Google APIs to any other app will adhere to Google API Services User Data Policy, including the Limited Use requirements.

## How we use your information

- To give you access to albums, including viewing, downloads and comments.
- To reply to your enquiries and comments.
- To keep the service secure, prevent misuse, and fix problems.

## Who receives your information

- Enquiries are passed to the studio's customer management system so the studio can reply to you.
- Hosting and infrastructure providers process data on our behalf to run the website. They may only use it to provide that service.
- Google processes photos and videos stored in the studio's Google Drive folders.
- We may disclose information where the law requires it.

## How long we keep it

- Enquiries and comments are kept while the album is active, and are deleted when you ask us to delete them or when the album is removed.
- Album analytics are kept while the album exists.
- Server logs are kept for a limited period for security purposes.

## Your choices

- You can ask us to show, correct or delete your personal information, or to remove an enquiry or comment you posted. Use the contact details below.
- The studio can disconnect its Google account at any time, which stops the website from reading its Drive folders. The studio can also remove the website's access from the Google Account permissions page at myaccount.google.com/permissions.

## Cookies and local storage

We store your album access token and display preferences in your browser's local storage so the album opens without asking for the password again. We do not use third-party advertising cookies.

## Children

The service is not aimed at children under 13, and we do not knowingly collect personal information from them.

## Security

We use HTTPS to protect information sent between your browser and our server. The studio's admin panel is protected by a login. No online service can guarantee complete security, so please keep your album password private.

## Changes to this policy

We may update this policy. The date at the top of the page shows when it was last changed.

## Contact

For privacy questions, or to ask for access, correction or deletion of your information, contact Magic Frames through the details on magicframes.co.in.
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
