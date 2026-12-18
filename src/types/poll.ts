import { IOption } from "./options";
import { IUser } from "./user";

export interface IPoll {
    _id: string;
    question: string;
    options: IOption[];
    __v: number;
    totalVotes:number
    createdAt:Date
    createdBy?: IUser & { _id?: string };
  }
  