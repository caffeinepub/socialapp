# SocialApp

## Current State
- Full-stack social app (Instagram-like) on ICP with Motoko backend + React frontend.
- Auth: Internet Identity only (no email/password).
- Backend: Stores user profiles, posts (images), comments, likes, follows, notifications. No backend APIs for fetching posts/reels/stories list.
- Frontend: Feed, Reels, Upload, Chat, Profile screens. Upload screen has file picker + blob storage upload + `postImage` backend call. However, posts are never fetched from backend; the feed only shows in-memory seed data. Uploaded posts go into local context state only (lost on refresh).
- Stories: StoryBar shows seed stories but has no upload flow.
- Reels: ReelsScreen shows seed reels (images only, no real video playback).
- Chat: Local-only DMs with seed users.

## Requested Changes (Diff)

### Add
- **Email/password login system**: Add username + password registration and login backed by the Motoko backend. Users create an account with email + password (hashed). On login, credentials are verified and a session principal is returned. This complements or replaces the Internet Identity button with a sign-up/login form.
- **Backend: `getPosts` endpoint** — returns all posts sorted by newest first.
- **Backend: `getReels` endpoint** — returns all reels (posts of type reel) sorted by newest first.
- **Backend: `getStories` endpoint** — returns all stories.
- **Backend: `postStory` endpoint** — creates a new story with a blob URL.
- **Backend: Post type differentiation** — distinguish posts vs reels vs stories by a `mediaType` field.
- **Story upload flow** — "Your story" button in StoryBar opens a file picker, uploads image/video to blob storage, calls `postStory`, and shows the new story in the bar.
- **Reel video playback** — ReelsScreen plays actual uploaded videos (using `<video>` tag) when the post has a video URL.
- **Frontend: fetch posts/reels/stories from backend on load** — replace seed data with real data fetched via new backend queries.

### Modify
- **AuthScreen**: Replace single Internet Identity button with a full sign-up / login form (email + password fields). Keep Internet Identity as a secondary option.
- **UploadScreen**: Already has file picker; ensure the uploaded blob URL is passed correctly and the post is persisted to backend AND appears in the feed after upload.
- **ReelsScreen**: Render `<video>` element for posts whose `imageUrl` points to a video (detect by URL or a `isVideo` flag from the post type field).
- **AppContext**: Remove seed data for posts/reels/stories. Load real data from backend queries on mount.
- **StoryBar**: Make "Your story" button functional — trigger file upload → blob storage → `postStory` → refresh stories.

### Remove
- Seed posts, reels, and stories from AppContext (replaced by backend data).

## Implementation Plan

1. **Backend (Motoko)**:
   - Add `EmailCredential` type: `{ email: Text; passwordHash: Text; principal: Principal }`.
   - Add `registerWithEmail(email, passwordHash)` — creates credential + auto-assigns user role.
   - Add `loginWithEmail(email, passwordHash)` — returns `?Principal` (validates credential).
   - Add `MediaType` variant: `#post | #reel | #story`.
   - Extend `Image` type with `mediaType: MediaType` and `isVideo: Bool`.
   - Add `Story` type: `{ storyId: Text; author: Principal; mediaUrl: Text; isVideo: Bool; createdAt: Int }`.
   - Add `postStory(storyId, mediaUrl, isVideo)` — stores a story.
   - Modify `postImage` to accept `mediaType` and `isVideo` parameters.
   - Add `getAllPosts()` — returns all `#post` type images sorted by newest first.
   - Add `getAllReels()` — returns all `#reel` type images sorted by newest first.
   - Add `getAllStories()` — returns all stories from the past 24h sorted by newest first.

2. **Frontend**:
   - **AuthScreen**: Build sign-up/login tabs with email + password inputs. On register: call `registerWithEmail`. On login: call `loginWithEmail`, then use the returned session to set up the identity context. Keep Internet Identity as a secondary "Sign in with II" option.
   - **useQueries**: Add `useGetPosts`, `useGetReels`, `useGetStories` hooks.
   - **AppContext**: On mount, fetch posts/reels/stories from backend via hooks. Remove seed data.
   - **UploadScreen**: Pass `mediaType` and `isVideo` when calling `postImage`. After success, invalidate `getAllPosts`/`getAllReels` query cache so feed refreshes.
   - **StoryBar**: Add click handler on "Your story" avatar — opens hidden file input, uploads to blob, calls `postStory`, invalidates stories query.
   - **ReelsScreen**: Use `<video>` tag (autoplay, muted, loop) when `reel.isVideo` is true; fallback to `<img>` for image reels.
   - **FeedScreen**: Use live posts from backend query (via AppContext or direct hook).
