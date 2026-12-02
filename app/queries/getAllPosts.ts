
import { gql } from "graphql-tag";


export const GetAllPostsDocument = gql`
  query GetAllPosts($first: Int!, $after: String) {
    getAllPosts(first: $first, after: $after) {
      posts {
        id
        content
        visibility
        imgURL
        imgURLs
        likesCount
        viewsCount
        isLiked
        isBookmarked
        isReposted
        repostsCount
        repostOfId
        commentsCount
        threadRootId
        threadPosition
        threadPartCount
        isThreadPart
        createdAt
        author {
          id
          username
          profileImgUrl
          firstName
          lastName
        }
        repostOf {
          id
          content
          visibility
          imgURLs
          likesCount
          viewsCount
          isLiked
          isBookmarked
          isReposted
          repostsCount
          commentsCount
          threadRootId
          threadPosition
          threadPartCount
          isThreadPart
          createdAt
          author {
            id
            username
            profileImgUrl
            firstName
            lastName
          }
        }
      }
      nextCursor
      hasMore
    }
  }
`;