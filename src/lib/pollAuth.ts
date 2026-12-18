import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import { connectToMongoDB } from "@/lib/mongodb";
import User from "@/models/User";
import Poll from "@/models/Poll";
import { Types } from "mongoose";

export async function getAuthenticatedDbUser() {
  const { getUser, isAuthenticated } = getKindeServerSession();
  if (!(await isAuthenticated())) {
    return null;
  }
  const kindeUser = await getUser();
  if (!kindeUser?.email) {
    return null;
  }
  await connectToMongoDB();
  return User.findOne({ email: kindeUser.email });
}

/** Session first, then client email (same pattern as other APIs in this app). */
export async function resolveDbUser(emailFromClient?: string | null) {
  const sessionUser = await getAuthenticatedDbUser();
  if (sessionUser) {
    return sessionUser;
  }
  if (!emailFromClient) {
    return null;
  }
  await connectToMongoDB();
  return User.findOne({ email: emailFromClient });
}

export async function assertPollCreator(pollId: string, emailFromClient?: string | null) {
  const user = await resolveDbUser(emailFromClient);
  if (!user) {
    return { error: "Unauthorized", status: 401 as const };
  }

  const poll = await Poll.findById(pollId);
  if (!poll) {
    return { error: "Poll not found", status: 404 as const };
  }

  if (!poll.createdBy || !poll.createdBy.equals(user._id as Types.ObjectId)) {
    return { error: "Only the poll creator can perform this action", status: 403 as const };
  }

  return { user, poll };
}