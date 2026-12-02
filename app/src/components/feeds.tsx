"use client"

import Image from "next/image";
import { LuMessageCircle } from "react-icons/lu";
import { AiOutlineRetweet } from "react-icons/ai";
import { FaRegHeart , FaHeart} from "react-icons/fa";
import { BsUpload } from "react-icons/bs";
import { FaRegBookmark, FaBookmark } from "react-icons/fa6";
import Link from "next/link";
import { CldImage } from 'next-cloudinary'
import { useLikePostMutation } from "@/lib/generated";
import { useUnlikePostMutation } from "@/lib/generated";
import { useBookmarkPostMutation } from "@/lib/generated";
import { useUnbookmarkPostMutation } from "@/lib/generated";
import { useRepostPostMutation } from "@/lib/generated";
import { useUnrepostPostMutation } from "@/lib/generated";
import { useQueryClient } from "@tanstack/react-query";
import { useDeletePostMutation } from "@/lib/generated";
import { useGetCurrentUserQuery } from "@/lib/generated";
import { useState } from "react";
import { BsThreeDots } from "react-icons/bs";
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";
import DeletePostModal from "./post/DeletePostModal";
import EditPostModal from "./post/EditPostModal";
import AddThreadPartModal from "./post/AddThreadPartModal";
import { MAX_THREAD_PARTS } from "@/lib/validation";
import { useMemo } from "react";
import { getFullName } from "@/lib/displayName";
import { Check, Eye, Lock, Users } from "lucide-react";
import { useUpdatePostVisibilityMutation } from "@/lib/generated";
import { useToast } from "@/app/context/toast-provider";

type PostVisibility = "PUBLIC" | "FOLLOWERS" | "PRIVATE";

const VISIBILITY_OPTIONS: { value: PostVisibility; label: string }[] = [
    { value: "PUBLIC", label: "Everyone" },
    { value: "FOLLOWERS", label: "Followers" },
    { value: "PRIVATE", label: "Only me" },
];

type RepostOriginal = {
  id: string;
  content: string;
  visibility?: PostVisibility;
  imgURLs?: string[] | null;
  createdAt: string;
  likesCount: number;
  viewsCount: number;
  isLiked: boolean;
  isBookmarked: boolean;
  isReposted: boolean;
  repostsCount: number;
  commentsCount: number;
  threadPartCount?: number;
  author?: {
    id: string;
    username: string;
    profileImgUrl?: string | null;
    firstName?: string | null;
    lastName?: string | null;
  } | null;
};

export function Feeds ({content, userImg, user, imgSrcs, created, likesCount, viewsCount, isLiked, id, commentsCount,firstName, lastName, isDetailPage = false, isBookmarked, isReposted, repostsCount, repostOf, threadPartCount, visibility = "PUBLIC"} : 
    {content : string, userImg? : string | null,
     user : string, imgSrcs : string[], firstName?: string, lastName?: string 
      created : string, likesCount : number | undefined, viewsCount?: number, isLiked : boolean | undefined, id: string, commentsCount: number | undefined
      isDetailPage?: boolean, isBookmarked?: boolean, isReposted?: boolean, repostsCount?: number,
      repostOf?: RepostOriginal | null, threadPartCount?: number, visibility?: PostVisibility
    }) {
    
    const { data } = useGetCurrentUserQuery({});
        
    const {mutateAsync: likePost} = useLikePostMutation();
    const {mutateAsync: unlikePost} = useUnlikePostMutation();
    const {mutateAsync: bookmarkPost} = useBookmarkPostMutation();
    const {mutateAsync: unbookmarkPost} = useUnbookmarkPostMutation();
    const {mutateAsync: repostPost} = useRepostPostMutation();
    const {mutateAsync: unrepostPost} = useUnrepostPostMutation();
    const updatePostVisibilityMutation = useUpdatePostVisibilityMutation();

    const deletePostMutation = useDeletePostMutation();

    const queryClient = useQueryClient();
    const { showToast } = useToast();

    const currUser = data?.currUser;

    const original = repostOf ?? null;
    const targetId = original?.id ?? id;
    const displayUser = original?.author?.username ?? user;
    const displayName = original
      ? getFullName(original.author) || user
      : getFullName({ firstName, lastName, username: user });
    const displayContent = original?.content ?? content;
    const displayVisibility = original?.visibility ?? visibility;
    const displayCreated = original?.createdAt ?? created;
    const displayLikesCount = original ? original.likesCount : likesCount;
    const displayViewsCount = (original ? original.viewsCount : viewsCount) ?? 0;
    const displayIsLiked = original ? original.isLiked : isLiked;
    const displayIsBookmarked = original ? original.isBookmarked : isBookmarked;
    const displayIsReposted = original ? original.isReposted : isReposted;
    const displayRepostsCount = original ? original.repostsCount : repostsCount;
    const displayCommentsCount = original ? original.commentsCount : commentsCount;
    const displayThreadPartCount = (original ? original.threadPartCount : threadPartCount) ?? 0;
    
    const [showMenu, setShowMenu] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showThreadModal, setShowThreadModal] = useState(false);
    const [shareMsg, setShareMsg] = useState("");
    const [carouselState, setCarouselState] = useState({ postId: targetId, imageIndex: 0 });
    const postImages = useMemo(
      () => (original ? (original.imgURLs ?? []) : imgSrcs) ?? [],
      [original, imgSrcs],
    );
    const activeImageIndex = carouselState.postId === targetId ? carouselState.imageIndex : 0;
    const currentImageIndex = postImages.length ? activeImageIndex % postImages.length : 0;

    const showPreviousImage = () => {
        setCarouselState({
            postId: targetId,
            imageIndex: (currentImageIndex - 1 + postImages.length) % postImages.length,
        });
    };

    const showNextImage = () => {
        setCarouselState({
            postId: targetId,
            imageIndex: (currentImageIndex + 1) % postImages.length,
        });
    };

    const invalidatePostCaches = () => {
        queryClient.invalidateQueries({queryKey: ["GetAllPosts"]});
        queryClient.invalidateQueries({ queryKey: ['GetUserByUsername', { username : user }] });
        queryClient.invalidateQueries({queryKey: ["GetCurrentUser"]});
        queryClient.invalidateQueries({queryKey: ["GetPostById", { postId: targetId }]});
        queryClient.invalidateQueries({queryKey: ["GetBookmarkedPosts"]});
        queryClient.invalidateQueries({queryKey: ["GetMediaPosts"]});
        queryClient.invalidateQueries({queryKey: ["GetPopularThreads"]});
    };

    const handleLikeToggle = async () => {
        try {
            if (displayIsLiked) {
                await unlikePost({ postId: targetId }); 
            } else {
                await likePost({ postId: targetId });
            }
            invalidatePostCaches();
        } catch (error) {
            console.error("Failed to update like status:", error);
        }   
    };

    const handleBookmarkToggle = async () => {
        try {
            if (displayIsBookmarked) {
                await unbookmarkPost({ postId: targetId });
            } else {
                await bookmarkPost({ postId: targetId });
            }
            invalidatePostCaches();
        } catch (error) {
            console.error("Failed to update bookmark status:", error);
        }
    };

    const handleRepostToggle = async () => {
        try {
            if (displayIsReposted) {
                await unrepostPost({ postId: targetId });
            } else {
                await repostPost({ postId: targetId });
            }
            invalidatePostCaches();
        } catch (error) {
            console.error("Failed to update repost status:", error);
        }
    };

    const handleShare = async () => {
        const url = `${window.location.origin}/dashboard/post/${targetId}`;
        try {
            if (typeof navigator !== "undefined" && navigator.share) {
                await navigator.share({ title: "Check out this post", url });
                return;
            }
            if (typeof navigator !== "undefined" && navigator.clipboard) {
                await navigator.clipboard.writeText(url);
                setShareMsg("Link copied!");
                setTimeout(() => setShareMsg(""), 2000);
            }
        } catch (error) {
            console.error("Failed to share post:", error);
        }
    };
    
    const handleVisibilityChange = async (next: PostVisibility) => {
        setShowMenu(false);

        if (next === visibility) {
            return;
        }

        const repostTotal = repostsCount ?? 0;
        if (visibility === "PUBLIC" && next !== "PUBLIC" && repostTotal > 0) {
            const confirmed = window.confirm(
                `Changing this post's visibility will remove ${repostTotal} repost${repostTotal === 1 ? "" : "s"}. Continue?`,
            );
            if (!confirmed) return;
        }

        try {
            await updatePostVisibilityMutation.mutateAsync({ postId: id, visibility: next });
            invalidatePostCaches();
            showToast({
                title: "Visibility updated",
                description: VISIBILITY_OPTIONS.find((option) => option.value === next)?.label,
            });
        } catch (error) {
            showToast({
                title: "Could not change visibility",
                description: error instanceof Error ? error.message : undefined,
            });
        }
    };

    const handleDeletePost = async () => {
        try {
          await deletePostMutation.mutateAsync({postId : id});
          queryClient.invalidateQueries({queryKey: ["GetAllPosts"]});
          queryClient.invalidateQueries({queryKey: ["GetPostById", { postId: id }]});
        } catch (error) {
          console.error("Failed to delete post:", error);  
        }
    }

    return(
        <div className="grid grid-cols-12 border-b border-gray-600">
            <div className="col-span-1">
                {userImg ? <Image alt="DP image" src={userImg} height={50} width={50}
                 className="rounded-full m-2 w-12 h-12" /> : <div className="w-12 h-12 rounded-full bg-blue-300 m-2"></div>}
            </div>
            <div className="col-span-11 m-2.5">
                   {original && (
                     <div className="flex items-center gap-2 text-slate-400 text-sm mb-1">
                       <AiOutlineRetweet />
                       <span>{user} reposted</span>
                     </div>
                   )}
                   <div className="flex justify-between">
                    <div>
                      <Link href={`/dashboard/${displayUser}`}
                       className="inline-block font-semibold cursor-pointer hover:scale-110 transition-transform duration-300">
                       <p className="font-semibold leading-tight">{displayName}</p>
                       {displayName !== displayUser && (
                         <p className="text-xs text-slate-500">@{displayUser}</p>
                       )}
                      </Link>
                    </div>
                    <div className="flex items-center gap-2">
                       {displayVisibility === "FOLLOWERS" && (
                         <span className="mt-2 flex items-center gap-1 text-xs text-slate-400" title="Visible to followers only">
                           <Users size={13} /> Followers
                         </span>
                       )}
                       {displayVisibility === "PRIVATE" && (
                         <span className="mt-2 flex items-center gap-1 text-xs text-slate-400" title="Visible only to you">
                           <Lock size={13} /> Only me
                         </span>
                       )}
                       <p className="text-slate-400 text-xs mt-2">{new Date(Number(displayCreated)).toLocaleString()}</p>
                       {!original && currUser?.username === user && (
                         <div className="relative">
                          <button onClick={() => setShowMenu((prev) => !prev)} 
                          className="p-2 rounded-full hover:bg-gray-800">
                          <BsThreeDots size={18} /></button>
                          {showMenu && (
                            <div className="absolute right-0 z-20 mt-2 w-52 rounded-lg border border-gray-700 bg-black shadow-lg">
                              <button
                               onClick={() => {
                               setShowMenu(false);
                               setShowEditModal(true);
                               }}
                               className="w-full px-4 py-3 text-left hover:bg-gray-800"
                               >
                                 Edit Post
                               </button>
                               {displayThreadPartCount < MAX_THREAD_PARTS && (
                                 <button
                                  onClick={() => {
                                   setShowMenu(false);
                                   setShowThreadModal(true);
                                  }}
                                  className="w-full px-4 py-3 text-left hover:bg-gray-800"
                                 >
                                  {displayThreadPartCount > 0 ? "Continue thread" : "Start a thread"}
                                 </button>
                               )}
                               <div className="border-t border-gray-700" />
                              <p className="px-4 pt-2 pb-1 text-xs uppercase tracking-wide text-slate-500">
                                Visibility
                              </p>
                              {VISIBILITY_OPTIONS.map((option) => (
                                <button
                                 key={option.value}
                                 onClick={() => void handleVisibilityChange(option.value)}
                                 disabled={updatePostVisibilityMutation.isPending}
                                 className="flex w-full items-center justify-between px-4 py-2 text-left hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                 <span>{option.label}</span>
                                 {visibility === option.value && (
                                   <Check size={16} className="text-blue-400" />
                                 )}
                                </button>
                              ))}
                              <div className="border-t border-gray-700" />
                              <button
                               onClick={()=> {
                                  setShowMenu(false);
                                  setShowDeleteModal(true);
                               }}
                                className="w-full px-4 py-3 text-left text-red-500 hover:bg-gray-800"
                              >
                                 Delete Post
                              </button> 
                            </div>
                          )}
                         </div>    
                        )
                       }
                    </div>
                  </div>
                    {displayThreadPartCount > 0 && (
                      <span className="mt-2 inline-flex items-center rounded-full border border-gray-700 px-2 py-0.5 text-xs text-slate-400">
                        Thread · {displayThreadPartCount} {displayThreadPartCount === 1 ? "part" : "parts"}
                      </span>
                    )}
                    {isDetailPage ? (
                      <p className="mt-2">{displayContent}</p>
                    ) : (
                      <Link href={`/dashboard/post/${targetId}`} className="mt-2 block">
                        <p>{displayContent}</p>
                      </Link>
                    )}
                    {postImages.length > 0 && (
                      <div className="relative mt-3">
                        {isDetailPage ? (
                          <CldImage
                            key={`${postImages[currentImageIndex]}-${currentImageIndex}`}
                            className="h-auto max-h-[32rem] w-full rounded-md object-contain"
                            alt={`Post image ${currentImageIndex + 1} of ${postImages.length}`}
                            src={postImages[currentImageIndex]}
                            width={1080}
                            height={1080}
                            crop="limit"
                          />
                        ) : (
                          <Link href={`/dashboard/post/${targetId}`} aria-label="Open post">
                            <CldImage
                              key={`${postImages[currentImageIndex]}-${currentImageIndex}`}
                              className="h-auto max-h-[32rem] w-full rounded-md object-contain"
                              alt={`Post image ${currentImageIndex + 1} of ${postImages.length}`}
                              src={postImages[currentImageIndex]}
                              width={1080}
                              height={1080}
                              crop="limit"
                            />
                          </Link>
                        )}
                        {postImages.length > 1 && (
                          <>
                            <button
                              type="button"
                              onClick={showPreviousImage}
                              aria-label="Show previous image"
                              className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-black/70 p-2 text-white hover:bg-black"
                            >
                              <FiChevronLeft size={22} />
                            </button>
                            <button
                              type="button"
                              onClick={showNextImage}
                              aria-label="Show next image"
                              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-black/70 p-2 text-white hover:bg-black"
                            >
                              <FiChevronRight size={22} />
                            </button>
                            <div
                              aria-live="polite"
                              aria-atomic="true"
                              className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-black/70 px-3 py-1 text-sm text-white"
                            >
                              {currentImageIndex + 1} / {postImages.length}
                            </div>
                          </>
                        )}
                      </div>
                    )}
                    
                <div className="relative mt-3 flex w-full items-center gap-x-5">
                    <div className="flex cursor-pointer items-center gap-1 hover:scale-120 transition-transform duration-300">
                        <Link href={isDetailPage ? "#comments" : `/dashboard/post/${targetId}#comments`} aria-label="View comments">
                          <LuMessageCircle size={18} />
                        </Link>
                        <span className="text-xs">{displayCommentsCount}</span>
                    </div>
                    <div className="flex items-center gap-1" aria-label={`${displayViewsCount} views`}>
                      <Eye size={18} />
                      <span className="text-xs">{displayViewsCount}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <div onClick={handleRepostToggle}
                       aria-label={displayIsReposted ? "Undo repost" : "Repost"}
                       className={`flex cursor-pointer items-center hover:scale-120 transition-transform duration-300 ${displayIsReposted ? "text-green-500" : ""}`}>
                       <AiOutlineRetweet size={18} /></div>
                      <span className="text-xs">{displayRepostsCount}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <div onClick={handleLikeToggle}
                      className={`flex cursor-pointer items-center hover:scale-120 transition-transform duration-300`}>
                      {displayIsLiked ? ( <FaHeart className="text-red-700" size={18} /> ) : (  <FaRegHeart size={18} /> )}</div>
                      <span className="text-xs">{displayLikesCount} Likes</span>
                    </div>
                    <div onClick={handleShare}
                     aria-label="Share post"
                     className="flex cursor-pointer items-center hover:scale-120 transition-transform duration-300"><BsUpload size={18} /></div>
                    <div onClick={handleBookmarkToggle}
                     aria-label={displayIsBookmarked ? "Remove bookmark" : "Bookmark"}
                     className="flex cursor-pointer items-center hover:scale-120 transition-transform duration-300">
                     {displayIsBookmarked ? <FaBookmark className="text-blue-400" size={18} /> : <FaRegBookmark size={18} />}</div>
                    {shareMsg && (
                      <span className="absolute -top-7 left-1/2 -translate-x-1/2 rounded bg-black/80 px-2 py-1 text-xs text-white">
                        {shareMsg}
                      </span>
                    )}
                </div>    
            </div>
                {showEditModal && (
                  <EditPostModal
                  postId={id}
                  initialContent={content}
                  initialImgURLs={postImages}
                  initialVisibility={visibility}
                  onClose={() => setShowEditModal(false)}
                />
                )} 
                {showDeleteModal && (
                  <DeletePostModal
                  onClose={() => setShowDeleteModal(false)}
                  onDelete={async () => {
                  await handleDeletePost();
                  setShowDeleteModal(false);
                  }}
                />
          )}
          {showThreadModal && (
            <AddThreadPartModal
              rootId={id}
              onClose={() => setShowThreadModal(false)}
            />
          )}
        </div>
    )
}