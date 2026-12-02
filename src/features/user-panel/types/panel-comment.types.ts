export type PanelCommentStatus = "approved" | "unapproved";

export interface PanelCommentAnswer {
  name: string;
  text: string;
}

export interface PanelComment {
  id: string;
  author: string;
  date: string;
  body: string;
  status: PanelCommentStatus;
  answers: PanelCommentAnswer[];
}

export interface CustomerCommentApi {
  verified: boolean;
  name: string;
  date: string;
  text: string;
  answer: PanelCommentAnswer[];
}
