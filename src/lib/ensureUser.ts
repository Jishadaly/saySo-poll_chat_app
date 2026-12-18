import User from "@/models/User";
import { connectToMongoDB } from "@/lib/mongodb";

type KindeProfile = {
  email?: string | null;
  given_name?: string | null;
  picture?: string | null;
};

export async function ensureUserRegistered(user: KindeProfile) {
  if (!user.email) return;

  await connectToMongoDB();

  const existingUser = await User.findOne({ email: user.email });
  if (existingUser) return;

  await User.create({
    username: user.given_name ?? user.email,
    email: user.email,
    profile: user.picture ?? "",
  });
}