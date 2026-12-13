export type PublicUser = {
  id: number;
  firstName: string;
  lastName: string;
  username: string;
  createdAt: string;
};

export type Reminder = {
  id: number;
  userId: number;
  title: string;
  content: string | null;
  category: string;
  emotion: string;
  backgroundColor: string | null;
  contentType: string;
  youtubeUrl: string | null;
  imageUrl: string | null;
  fileName: string | null;
  filePath: string | null;
  fileSize: number | null;
  fileType: string | null;
  positionX: number;
  positionY: number;
  width: number | null;
  height: number | null;
  createdAt: string;
  updatedAt: string;
};

export type ContentType = "text" | "video" | "image" | "file" | "mixed";

export type ReminderInput = {
  title: string;
  category: string;
  contentType: ContentType;
  content?: string;
  youtubeUrl?: string;
  emotion?: string;
  backgroundColor?: string;
  file?: {
    uri: string;
    name: string;
    type: string;
  } | null;
};
