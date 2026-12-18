import { Schema, model, Types, Document, models } from 'mongoose';
import { IUser } from './User';
import { IPoll } from './Poll';


export interface IMessageReaction {
  emoji: string;
  users: Types.ObjectId[] | IUser[];
}

export interface IMessage extends Document {
  poll: Types.ObjectId | IPoll;
  text: string;
  user: Types.ObjectId | IUser ; 
  time: Date;
  parentMessage?: Types.ObjectId | IMessage;
  reactions: IMessageReaction[];
  isDeleted?: boolean;
}


const messageSchema = new Schema<IMessage>({
  poll: { type: Types.ObjectId, required:true},
  text: { type: String, required: true }, 
  user: { type: Types.ObjectId, ref: 'User', required: true }, 
  time: { type: Date, default: Date.now },
  parentMessage: { type: Types.ObjectId, ref: 'Message' },
  reactions: [{
    emoji: { type: String, required: true },
    users: [{ type: Types.ObjectId, ref: 'User' }],
  }],
  isDeleted: { type: Boolean, default: false },
});


const Message =models.Message || model<IMessage>('Message', messageSchema);

export default Message;
