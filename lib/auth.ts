import {redirect} from "next/navigation";

import { createServerSupabaseClient } from "./supabase/server";

export async function requireUser(){
    const supabase = await createServerSupabaseClient();

    const {
        data: { user },
        error,
    } = await supabase.auth.getUser();

    if(error || !user){
        redirect("/login");
    }
    return user;
}