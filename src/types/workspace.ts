export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  read: boolean;
  createdAt: number | null;
}
export interface Inbox {
  items: NotificationItem[];
  unread: number;
}
export interface Teammate {
  uid: string;
  name: string;
  division: string;
}
