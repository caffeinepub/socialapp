import Map "mo:core/Map";
import List "mo:core/List";
import Principal "mo:core/Principal";
import Text "mo:core/Text";

module {
  type OldActor = {
    users : Map.Map<Principal.Principal, {
      username : Text;
      bio : ?Text;
      avatarUrl : ?Text;
    }>;
    images : Map.Map<Text, {
      imageId : Text;
      author : Principal.Principal;
      caption : ?Text;
      url : Text;
      tags : [Text];
      createdAt : Int;
    }>;
    comments : Map.Map<Text, [ {
      author : Principal.Principal;
      content : Text;
      timestamp : Int;
    } ]>;
    likes : Map.Map<Text, [ {
      author : Principal.Principal;
      timestamp : Int;
    } ]>;
    followers : Map.Map<Principal.Principal, [Principal.Principal]>;
    notifications : Map.Map<Principal.Principal, [ {
      notificationId : Text;
      user : Principal.Principal;
      notificationType : {
        #like : Text;
        #comment : Text;
        #follow : Principal.Principal;
      };
      content : ?Text;
      timestamp : Int;
      isRead : Bool;
    } ]>;
  };

  type NewActor = {
    emailCredentials : Map.Map<Text, {
      email : Text;
      passwordHash : Text;
    }>;
    userProfiles : Map.Map<Principal.Principal, {
      username : Text;
      bio : ?Text;
      avatarUrl : ?Text;
    }>;
    posts : Map.Map<Text, {
      postId : Text;
      author : Principal.Principal;
      caption : ?Text;
      url : Text;
      tags : [Text];
      isReel : Bool;
      isVideo : Bool;
      createdAt : Int;
    }>;
    postComments : Map.Map<Text, List.List<{
      author : Principal.Principal;
      content : Text;
      timestamp : Int;
    }>>;
    postLikes : Map.Map<Text, List.List<Principal.Principal>>;
    userFollowers : Map.Map<Principal.Principal, List.List<Principal.Principal>>;
    userNotifications : Map.Map<Principal.Principal, List.List<{
      notificationId : Text;
      user : Principal.Principal;
      notificationType : {
        #like : Text;
        #comment : Text;
        #follow : Principal.Principal;
      };
      content : ?Text;
      timestamp : Int;
      isRead : Bool;
    }>>;
    stories : Map.Map<Text, {
      storyId : Text;
      author : Principal.Principal;
      mediaUrl : Text;
      isVideo : Bool;
      createdAt : Int;
    }>;
  };

  public func run(old : OldActor) : NewActor {
    let posts = Map.empty<Text, {
      postId : Text;
      author : Principal.Principal;
      caption : ?Text;
      url : Text;
      tags : [Text];
      isReel : Bool;
      isVideo : Bool;
      createdAt : Int;
    }>();
    let postComments = old.comments.map<Text, [ {
      author : Principal.Principal;
      content : Text;
      timestamp : Int;
    } ], List.List<{
      author : Principal.Principal;
      content : Text;
      timestamp : Int;
    }>>(func(_id, comments) { List.fromArray<{
      author : Principal.Principal;
      content : Text;
      timestamp : Int;
    }>(comments) });
    let postLikes = Map.empty<Text, List.List<Principal.Principal>>();
    let userFollowers = old.followers.map<Principal.Principal, [Principal.Principal], List.List<Principal.Principal>>(func(_id, followers) { List.fromArray<Principal.Principal>(followers) });
    let userNotifications = old.notifications.map<Principal.Principal, [ {
      notificationId : Text;
      user : Principal.Principal;
      notificationType : {
        #like : Text;
        #comment : Text;
        #follow : Principal.Principal;
      };
      content : ?Text;
      timestamp : Int;
      isRead : Bool;
    } ], List.List<{
      notificationId : Text;
      user : Principal.Principal;
      notificationType : {
        #like : Text;
        #comment : Text;
        #follow : Principal.Principal;
      };
      content : ?Text;
      timestamp : Int;
      isRead : Bool;
    }>>(func(_id, notifications) { List.fromArray<{
      notificationId : Text;
      user : Principal.Principal;
      notificationType : {
        #like : Text;
        #comment : Text;
        #follow : Principal.Principal;
      };
      content : ?Text;
      timestamp : Int;
      isRead : Bool;
    }>(notifications) });
    let stories = Map.empty<Text, {
      storyId : Text;
      author : Principal.Principal;
      mediaUrl : Text;
      isVideo : Bool;
      createdAt : Int;
    }>();
    let emailCredentials = Map.empty<Text, {
      email : Text;
      passwordHash : Text;
    }>();
    {
      userProfiles = old.users;
      posts;
      postComments;
      postLikes;
      userFollowers;
      userNotifications;
      stories;
      emailCredentials;
    };
  };
};
