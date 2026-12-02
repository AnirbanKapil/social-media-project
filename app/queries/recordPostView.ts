import { gql } from "graphql-tag";

export const RecordPostViewDocument = gql`
  mutation RecordPostView($postId: String!) {
    recordPostView(postId: $postId) {
      id
      viewsCount
    }
  }
`;
