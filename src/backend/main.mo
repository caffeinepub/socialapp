import Array "mo:core/Array";
import Map "mo:core/Map";
import Text "mo:core/Text";
import Runtime "mo:core/Runtime";
import Principal "mo:core/Principal";
import Time "mo:core/Time";
import Iter "mo:core/Iter";
import List "mo:core/List";
import AccessControl "authorization/access-control";
import MixinStorage "blob-storage/Mixin";
import MixinAuthorization "authorization/MixinAuthorization";
import Migration "migration";

(with migration = Migration.run)
actor {
  let accessControlState = AccessControl.initState();

  include MixinAuthorization(accessControlState);
  include MixinStorage();

  // Types
  public type EmailCredential = {
    email : Text;
    passwordHash : Text;
  };

  public type UserProfile = {
    username : Text;
    bio : ?Text;
    avatarUrl : ?Text;
  };

  public type Post = {
    postId : Text;
    author : Principal;
    caption : ?Text;
    url : Text;
    tags : [Text];
    isReel : Bool;
    isVideo : Bool;
    createdAt : Int;
  };

  public type Comment = {
    author : Principal;
    content : Text;
    timestamp : Int;
  };

  public type Notification = {
    notificationId : Text;
    user : Principal;
    notificationType : {
      #like : Text;
      #comment : Text;
      #follow : Principal;
    };
    content : ?Text;
    timestamp : Int;
    isRead : Bool;
  };

  public type Story = {
    storyId : Text;
    author : Principal;
    mediaUrl : Text;
    isVideo : Bool;
    createdAt : Int;
  };

  // Storage
  let emailCredentials = Map.empty<Text, EmailCredential>();
  let userProfiles = Map.empty<Principal, UserProfile>();
  let posts = Map.empty<Text, Post>();
  let postComments = Map.empty<Text, List.List<Comment>>();
  let postLikes = Map.empty<Text, List.List<Principal>>();
  let userFollowers = Map.empty<Principal, List.List<Principal>>();
  let userNotifications = Map.empty<Principal, List.List<Notification>>();
  let stories = Map.empty<Text, Story>();

  public shared ({ caller }) func registerWithEmail(email : Text, passwordHash : Text) : async ?Text {
    if (emailCredentials.containsKey(email)) {
      return ?("Email already taken. Please choose a different one.");
    };

    let credential : EmailCredential = {
      email;
      passwordHash;
    };

    emailCredentials.add(email, credential);

    AccessControl.assignRole(accessControlState, caller, caller, #user);

    null;
  };

  public shared ({ caller }) func loginWithEmail(email : Text, passwordHash : Text) : async Bool {
    switch (emailCredentials.get(email)) {
      case (null) { false };
      case (?cred) { cred.passwordHash == passwordHash };
    };
  };

  // User profile methods
  public shared ({ caller }) func createUserProfile(username : Text, bio : ?Text, avatarUrl : ?Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can create profiles");
    };

    let profile : UserProfile = {
      username;
      bio;
      avatarUrl;
    };
    userProfiles.add(caller, profile);
  };

  public query ({ caller }) func getCallerUserProfile() : async ?UserProfile {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can access profiles");
    };
    userProfiles.get(caller);
  };

  public shared ({ caller }) func saveCallerUserProfile(profile : UserProfile) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can save profiles");
    };
    userProfiles.add(caller, profile);
  };

  public query ({ caller }) func getUserProfile(principal : Principal) : async ?UserProfile {
    // Public query - anyone can view any user's profile
    userProfiles.get(principal);
  };

  // Post functions
  public shared ({ caller }) func createPost(
    postId : Text,
    caption : ?Text,
    url : Text,
    tags : [Text],
    isReel : Bool,
    isVideo : Bool,
  ) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can create posts");
    };

    let post : Post = {
      postId;
      author = caller;
      caption;
      url;
      tags;
      isReel;
      isVideo;
      createdAt = Time.now();
    };
    posts.add(postId, post);

    addNotification(postId, "post", caption);
  };

  func filterAndSortPosts(isReel : Bool) : [Post] {
    posts.values().toArray().filter(
      func(post) {
        post.isReel == isReel;
      }
    ).sort(
      func(a, b) {
        if (a.createdAt > b.createdAt) { return #less };
        if (a.createdAt < b.createdAt) { return #greater };
        #equal;
      }
    );
  };

  public query ({ caller }) func getAllPosts() : async [Post] {
    // Public query - no authorization needed
    filterAndSortPosts(false);
  };

  public query ({ caller }) func getAllReels() : async [Post] {
    // Public query - no authorization needed
    filterAndSortPosts(true);
  };

  public shared ({ caller }) func likePost(postId : Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can like posts");
    };

    let currentLikes = switch (postLikes.get(postId)) {
      case (null) { List.empty<Principal>() };
      case (?likes) { likes };
    };

    let likesArray = currentLikes.toArray();
    if (likesArray.any(func(p) { p == caller })) {
      Runtime.trap("You have already liked this post");
    };

    currentLikes.add(caller);
    postLikes.add(postId, currentLikes);
    addNotification(postId, "like", null);
  };

  public shared ({ caller }) func commentOnPost(postId : Text, content : Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can comment");
    };

    let comment : Comment = {
      author = caller;
      content;
      timestamp = Time.now();
    };

    let currentComments = switch (postComments.get(postId)) {
      case (null) { List.empty<Comment>() };
      case (?c) { c };
    };

    let newComments = List.empty<Comment>();
    newComments.add(comment);
    currentComments.toArray().forEach(func(c) { newComments.add(c) });
    postComments.add(postId, newComments);
    addNotification(postId, "comment", ?content);
  };

  public query ({ caller }) func getComments(postId : Text) : async [Comment] {
    // Public query - no authorization needed
    switch (postComments.get(postId)) {
      case (null) { [] };
      case (?comments) { comments.toArray() };
    };
  };

  // Story functions
  public shared ({ caller }) func createStory(storyId : Text, mediaUrl : Text, isVideo : Bool) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can create stories");
    };

    let story : Story = {
      storyId;
      author = caller;
      mediaUrl;
      isVideo;
      createdAt = Time.now();
    };
    stories.add(storyId, story);
  };

  public query ({ caller }) func getAllStories() : async [Story] {
    // Public query - no authorization needed
    let now = Time.now();
    let past24h = 24 * 60 * 60 * 1_000_000_000;

    stories.values().toArray().filter(
      func(story) {
        now - story.createdAt <= past24h;
      }
    ).sort(
      func(a, b) {
        if (a.createdAt > b.createdAt) { return #less };
        if (a.createdAt < b.createdAt) { return #greater };
        #equal;
      }
    );
  };

  // Follow functions
  public shared ({ caller }) func follow(target : Principal) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can follow");
    };

    let currentFollowers = switch (userFollowers.get(target)) {
      case (null) { List.empty<Principal>() };
      case (?f) { f };
    };

    let followersArray = currentFollowers.toArray();
    if (followersArray.any(func(p) { p == caller })) {
      Runtime.trap("You are already following this user");
    };

    let newFollowers = List.empty<Principal>();
    newFollowers.add(caller);
    currentFollowers.toArray().forEach(func(f) { newFollowers.add(f) });
    userFollowers.add(target, newFollowers);
    addNotification("", "follow", null);
  };

  public query ({ caller }) func getFollowers(principal : Principal) : async [Principal] {
    // Public query - no authorization needed
    switch (userFollowers.get(principal)) {
      case (null) { [] };
      case (?followers) { followers.toArray() };
    };
  };

  // Notification functions
  public query ({ caller }) func getNotifications() : async [Notification] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view notifications");
    };

    switch (userNotifications.get(caller)) {
      case (null) { [] };
      case (?notifications) { notifications.toArray() };
    };
  };

  // Helper to add notifications
  func addNotification(itemId : Text, notificationType : Text, content : ?Text) {
    let notificationKind = switch (notificationType) {
      case ("like") { #like(itemId) };
      case ("comment") { #comment(itemId) };
      case ("follow") { #follow(Principal.fromText("anonymous")) };
      case (_) { #like(itemId) };
    };

    let notification : Notification = {
      notificationId = itemId;
      user = Principal.fromText("anonymous");
      notificationType = notificationKind;
      content;
      timestamp = Time.now();
      isRead = false;
    };

    let currentNotifications = switch (userNotifications.get(Principal.fromText("anonymous"))) {
      case (null) { List.empty<Notification>() };
      case (?notifications) { notifications };
    };

    let newNotifications = List.empty<Notification>();
    newNotifications.add(notification);
    currentNotifications.toArray().forEach(func(n) { newNotifications.add(n) });
    userNotifications.add(Principal.fromText("anonymous"), newNotifications);
  };
};
