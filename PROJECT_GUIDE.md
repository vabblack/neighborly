# How Neighborly works

Neighborly uses ordinary Django pages and the default SQLite database. The visitor sees the public landing page first. A person creates an account using Django's built-in `User` model plus a `MemberProfile` that stores their neighborhood and approval status.

## Request lifecycle

1. **URL:** `/join/` in `home/urls.py` points to the `signup` view.
2. **Form:** `SignUpForm` in `home/forms.py` checks the submitted fields and password. Its `save()` method creates a `User` and a `MemberProfile` with `is_approved=False`.
3. **View and template:** `signup` in `home/views.py` logs the person in and sends them to `pending.html`. The account exists, but the protected member views in `home/access.py` redirect it back to the pending page.
4. **Approval:** A staff user opens `/manage/` and submits the approval form. `approve_member` changes the profile to approved. Django admin at `/admin/` offers the same approval control.
5. **Member pages:** The approved person logs in and reaches `/member/`. They can publish a `ServiceOffering` or a `ServiceRequest`. Each record has a foreign key to the user who created it. Offers and open requests appear on their boards. A person can close only their own request.

Templates render HTML, forms validate incoming data, views decide what happens, models store records, and URLs connect browser paths to views. Django's session system remembers who is logged in. Each protected view checks approval or staff status on the server, so typing a URL directly does not bypass the workflow.

## Five-minute class demo

1. Show the landing page and explain the example neighborhood board.
2. Register a member and show the pending screen.
3. Try the member URL while pending; it redirects back to pending.
4. Log in as the superuser and approve the member at `/manage/`.
5. Log in as the member, create an offer and a request, browse both boards, and close the request.

The project intentionally keeps communication between neighbors outside the app. It demonstrates registration, approval, authorization, and CRUD style record creation without adding messaging or payment systems.
