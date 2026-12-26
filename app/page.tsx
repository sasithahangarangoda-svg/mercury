import { requireUser } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function Page(){
  const user = await requireUser();

  redirect( user ? "/dashboard": "/login");
}