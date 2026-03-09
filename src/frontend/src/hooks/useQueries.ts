import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  Post as BackendPost,
  Story as BackendStory,
  UserProfile,
} from "../backend.d";
import { useActor } from "./useActor";

export function useCallerProfile() {
  const { actor, isFetching } = useActor();
  return useQuery<UserProfile | null>({
    queryKey: ["callerProfile"],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getCallerUserProfile();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useNotifications() {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["notifications"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getNotifications();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useCreateProfile() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      username,
      bio,
      avatarUrl,
    }: {
      username: string;
      bio: string | null;
      avatarUrl: string | null;
    }) => {
      if (!actor) throw new Error("Not authenticated");
      return actor.createUserProfile(username, bio, avatarUrl);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["callerProfile"] });
    },
  });
}

export function useSaveProfile() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (profile: UserProfile) => {
      if (!actor) throw new Error("Not authenticated");
      return actor.saveCallerUserProfile(profile);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["callerProfile"] });
    },
  });
}

// ── Post / Reel / Story queries ───────────────────────────

export function useGetPosts() {
  const { actor, isFetching } = useActor();
  return useQuery<BackendPost[]>({
    queryKey: ["allPosts"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getAllPosts();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useGetReels() {
  const { actor, isFetching } = useActor();
  return useQuery<BackendPost[]>({
    queryKey: ["allReels"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getAllReels();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useGetStories() {
  const { actor, isFetching } = useActor();
  return useQuery<BackendStory[]>({
    queryKey: ["allStories"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getAllStories();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useCreatePost() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      postId,
      caption,
      url,
      tags,
      isReel,
      isVideo,
    }: {
      postId: string;
      caption: string | null;
      url: string;
      tags: string[];
      isReel: boolean;
      isVideo: boolean;
    }) => {
      if (!actor) throw new Error("Not authenticated");
      return actor.createPost(postId, caption, url, tags, isReel, isVideo);
    },
    onSuccess: (_data, variables) => {
      if (variables.isReel) {
        queryClient.invalidateQueries({ queryKey: ["allReels"] });
      } else {
        queryClient.invalidateQueries({ queryKey: ["allPosts"] });
      }
    },
  });
}

export function useCreateStory() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      storyId,
      mediaUrl,
      isVideo,
    }: {
      storyId: string;
      mediaUrl: string;
      isVideo: boolean;
    }) => {
      if (!actor) throw new Error("Not authenticated");
      return actor.createStory(storyId, mediaUrl, isVideo);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["allStories"] });
    },
  });
}

export function useLikePost() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (postId: string) => {
      if (!actor) throw new Error("Not authenticated");
      return actor.likePost(postId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["allPosts"] });
      queryClient.invalidateQueries({ queryKey: ["allReels"] });
    },
  });
}

export function useCommentOnPost() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      postId,
      content,
    }: {
      postId: string;
      content: string;
    }) => {
      if (!actor) throw new Error("Not authenticated");
      return actor.commentOnPost(postId, content);
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["comments", variables.postId],
      });
    },
  });
}

export function useGetComments(postId: string) {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["comments", postId],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getComments(postId);
    },
    enabled: !!actor && !isFetching && !!postId,
  });
}

export function useRegisterWithEmail() {
  const { actor } = useActor();
  return useMutation({
    mutationFn: async ({
      email,
      passwordHash,
    }: {
      email: string;
      passwordHash: string;
    }) => {
      if (!actor) throw new Error("Not authenticated");
      return actor.registerWithEmail(email, passwordHash);
    },
  });
}

export function useLoginWithEmail() {
  const { actor } = useActor();
  return useMutation({
    mutationFn: async ({
      email,
      passwordHash,
    }: {
      email: string;
      passwordHash: string;
    }) => {
      if (!actor) throw new Error("Not authenticated");
      return actor.loginWithEmail(email, passwordHash);
    },
  });
}

export function useFollow() {
  const { actor } = useActor();
  return useMutation({
    mutationFn: async (targetPrincipal: string) => {
      if (!actor) throw new Error("Not authenticated");
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return actor.follow(targetPrincipal as any);
    },
  });
}

// ── Legacy aliases (kept for backward compat) ────────────

/** @deprecated Use useCreatePost instead */
export function usePostImage() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      imageId,
      caption,
      url,
      tags,
    }: {
      imageId: string;
      caption: string | null;
      url: string;
      tags: string[];
    }) => {
      if (!actor) throw new Error("Not authenticated");
      return actor.createPost(imageId, caption, url, tags, false, false);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["allPosts"] });
    },
  });
}
