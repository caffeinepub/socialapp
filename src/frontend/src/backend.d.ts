import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface Comment {
    content: string;
    author: Principal;
    timestamp: bigint;
}
export interface Post {
    url: string;
    createdAt: bigint;
    tags: Array<string>;
    isReel: boolean;
    author: Principal;
    caption?: string;
    isVideo: boolean;
    postId: string;
}
export interface Story {
    storyId: string;
    createdAt: bigint;
    author: Principal;
    mediaUrl: string;
    isVideo: boolean;
}
export interface Notification {
    content?: string;
    notificationType: {
        __kind__: "like";
        like: string;
    } | {
        __kind__: "comment";
        comment: string;
    } | {
        __kind__: "follow";
        follow: Principal;
    };
    user: Principal;
    isRead: boolean;
    timestamp: bigint;
    notificationId: string;
}
export interface UserProfile {
    bio?: string;
    username: string;
    avatarUrl?: string;
}
export enum UserRole {
    admin = "admin",
    user = "user",
    guest = "guest"
}
export interface backendInterface {
    assignCallerUserRole(user: Principal, role: UserRole): Promise<void>;
    commentOnPost(postId: string, content: string): Promise<void>;
    createPost(postId: string, caption: string | null, url: string, tags: Array<string>, isReel: boolean, isVideo: boolean): Promise<void>;
    createStory(storyId: string, mediaUrl: string, isVideo: boolean): Promise<void>;
    createUserProfile(username: string, bio: string | null, avatarUrl: string | null): Promise<void>;
    follow(target: Principal): Promise<void>;
    getAllPosts(): Promise<Array<Post>>;
    getAllReels(): Promise<Array<Post>>;
    getAllStories(): Promise<Array<Story>>;
    getCallerUserProfile(): Promise<UserProfile | null>;
    getCallerUserRole(): Promise<UserRole>;
    getComments(postId: string): Promise<Array<Comment>>;
    getFollowers(principal: Principal): Promise<Array<Principal>>;
    getNotifications(): Promise<Array<Notification>>;
    getUserProfile(principal: Principal): Promise<UserProfile | null>;
    isCallerAdmin(): Promise<boolean>;
    likePost(postId: string): Promise<void>;
    loginWithEmail(email: string, passwordHash: string): Promise<boolean>;
    registerWithEmail(email: string, passwordHash: string): Promise<string | null>;
    saveCallerUserProfile(profile: UserProfile): Promise<void>;
}
