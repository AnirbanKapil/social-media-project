

"use client";

import Image from "next/image";
import { IoMdArrowRoundBack } from "react-icons/io";
import { Feeds } from "@/app/src/components/feeds";
import { Loader } from "@/app/src/components/loader";
import { useGetUserByUsernameQuery } from "@/lib/generated";
import { useFollowUserMutation } from "@/lib/generated";
import { useUnfollowUserMutation } from "@/lib/generated";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { useGetCurrentUserQuery } from "@/lib/generated";
import { useCreateConversationMutation } from "@/lib/generated";
import { useRouter } from "next/navigation";
import { useToast } from "@/app/context/toast-provider";
import { getFullName } from "@/lib/displayName";

export default function UsersPage() {

   const userName = useParams().username as string;  

   const { data : profileData, isLoading, error } = useGetUserByUsernameQuery({ username: userName || "" },
        {
        staleTime: 0, 
        refetchOnWindowFocus: false 
        }
   );
   
   const router = useRouter();

   const { data : currentuserData } = useGetCurrentUserQuery({});
   const createConversationMutation = useCreateConversationMutation();

    const { mutateAsync: followUser } = useFollowUserMutation();
    const { mutateAsync: unfollowUser } = useUnfollowUserMutation();
   
    const queryClient = useQueryClient();
   const { showToast } = useToast();

    if (isLoading) return <Loader />;

    if (error) {
    const err = error as Error;
    return <p>Error: {err.message}</p>;
    }

    if (!profileData) return <p>No data</p>;

    const user = profileData?.getUserByUsername;

    const userId = user?.id;
    const currUserId = currentuserData?.currUser?.id
    const isOwnProfile = userId === currUserId ;

    const isFollowing = user?.isFollowing

    const handleFollow = async () => {
      if (!userId) return;
      try {
        if(isFollowing){
          await unfollowUser({to : userId})
        }else {
          await followUser({to : userId})
        }

        queryClient.invalidateQueries({
          queryKey: ["GetUserByUsername"]
        })
      } catch (err) {
        showToast({
          title: isFollowing ? "Could not unfollow user" : "Could not follow user",
          description: err instanceof Error ? err.message : undefined,
        });
      }
    };

    const handleSendMessage = async () => {
      if(!userId) return;
      try {
        const conversation = await createConversationMutation.mutateAsync({
        userId
        });
        router.push(`/messages?conversationId=${conversation.createConversation?.id}`)
      } catch (error) {
        showToast({
          title: "Could not start conversation",
          description: error instanceof Error ? error.message : undefined,
        });
      }
    };
  
  return (
    <div className="text-white">
      <div className="flex justify-start items-center gap-4 mx-2">
         <Link href="/dashboard"
          className="cursor-pointer hover:scale-110 transition-transform duration-300 p-2 inline-block">
          <IoMdArrowRoundBack size={24} />
         </Link>
         
         <div>
            <h1 className="font-bold">{getFullName(user)}</h1>
            <p className="text-sm text-slate-500">@{user?.username}</p>
            <p className="text-slate-600 mx-1">Posts {user?.posts?.length}</p>
         </div>
      </div>
      <div className="border-b border-slate-800 my-5">
      <div className="flex flex-wrap items-center gap-3">
       {user?.profileImgUrl ? (
          <Image
           className="mx-4 rounded-full"
           alt="profileImg"
           src={user.profileImgUrl}
           width={100}
           height={100}
       />
       ) : <div className="w-18 h-18 rounded-full bg-blue-300 m-3"></div>}
       {!isOwnProfile && <button className="self-center bg-slate-200 text-black p-1 mx-9 rounded-lg hover:scale-110"
        onClick={handleSendMessage}   
       >
        Send Message
       </button>}
      </div>  
        <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="mx-5 my-4">
         <h1 className="font-extrabold text-3xl">{getFullName(user)}</h1>
         <p className="text-slate-500">@{user?.username}</p>
        </div> 
        {!isOwnProfile &&  (<button onClick={handleFollow}
        className="self-center block-inline mt-2 p-2 mx-3 cursor-pointer 
         hover:bg-blue-400 hover:scale-120 transition-transform duration-300 bg-blue-600 rounded-lg">
           {isFollowing ? "Unfollow" : "Follow"}
        </button>
      )}
        </div> 
        <div className="flex flex-wrap items-center gap-x-6">
        <p className="mx-4 my-6 text-slate-600">{user?.followersCount} Followers</p>
        <p className="mx-4 my-6 text-slate-600">{user?.followingCount} Following</p>
        </div>
      </div> 
      <div>
        {user?.posts && user?.posts.map((post) => (
          <Feeds key={post?.id} userImg={user?.profileImgUrl}
          id={post?.id || ""}
          content={post?.content || "No content available"} 
          visibility={post?.visibility}
          user={user?.username || "Unknown User"}
          firstName={user?.firstName ?? undefined}
          lastName={user?.lastName ?? undefined}
          imgSrcs={post?.imgURLs ?? []}
          created={post?.createdAt || "unknown"}
          likesCount={post?.likesCount}
          viewsCount={post?.viewsCount}
          isLiked={post?.isLiked}
          isBookmarked={post?.isBookmarked}
          isReposted={post?.isReposted}
          repostsCount={post?.repostsCount}
          repostOf={post?.repostOf}
          commentsCount={post?.commentsCount}
          threadPartCount={post?.threadPartCount}
          />
        ))}
      </div>
    </div>
  );
}