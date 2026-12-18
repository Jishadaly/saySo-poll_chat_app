
import Header from "@/components/Header"
import Main from "@/components/Main";
import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import { redirect } from "next/navigation";
import Poll from "@/models/Poll";
import { connectToMongoDB } from "@/lib/mongodb";
import { ensureUserRegistered } from "@/lib/ensureUser";
import { IPoll } from "@/types/poll";


async function getPolls(): Promise<IPoll[]> {
  await connectToMongoDB();
  const polls = await Poll.find({})
    .sort({ totalVotes: -1 })
    .populate("createdBy", "email username")
    .lean();
  return JSON.parse(JSON.stringify(polls)) as IPoll[];
}

export default async function Page(){

  const { isAuthenticated , getUser } =  getKindeServerSession();
  
  const user = await getUser();
  const authenticated = await isAuthenticated();

  if (!authenticated || !user) {
    redirect("/");
  }

  try {
    await ensureUserRegistered(user);
  } catch {
    // User can still use the dashboard if profile sync fails
  }

  let polls: IPoll[] = [];
  try {
    polls = await getPolls();
  } catch {
    polls = [];
  }

  return (
    <div className="flex flex-col h-screen">
      <Header />
      <div className="flex-1 flex flex-col md:flex-row min-h-0 overflow-hidden">
      <Main polls={polls}/>
      </div>
    </div>
  )
}


function CheckIcon(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M20 6 9 17l-5-5" />
    </svg>
  )
}


function PlusIcon(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 12h14" />
      <path d="M12 5v14" />
    </svg>
  )
}