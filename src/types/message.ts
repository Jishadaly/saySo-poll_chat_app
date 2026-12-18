import { IUser } from "./user";

export interface IMessageReaction {
  emoji: string;
  users?: IUser[];
}

export interface IMessage {
    _id?: string;
    poll?: string;
    text?: string;
    time?: string;
    user?: IUser;
    parentMessage?: {
      _id?: string;
      text?: string;
      user?: IUser;
      isDeleted?: boolean;
    };
    reactions?: IMessageReaction[];
    isDeleted?: boolean;
    __v?: number;
  }