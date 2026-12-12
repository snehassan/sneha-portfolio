import data from "./books.json";

/**
 * The bookshelf at /bookshelf. Edit it at /bookshelf/admin (commits
 * books.json to GitHub, live after the rebuild) or by hand here.
 */
export type BookStatus = "reading" | "read" | "next";

export type Book = {
  title: string;
  author: string;
  status: BookStatus;
  /** 1-5, or 0 for "no rating" */
  rating: number;
  /** one-line take, in your words */
  take: string;
  /** YYYY-MM when finished (optional) */
  finished: string;
  /** slug of a blog post this book inspired (optional) */
  post: string;
};

export const books: Book[] = data as Book[];

export const STATUS_LABEL: Record<BookStatus, string> = {
  reading: "Reading now",
  read: "Read",
  next: "Up next",
};
