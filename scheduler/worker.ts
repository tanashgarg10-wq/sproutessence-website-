type SchedulerEnvironment = { ORDER_JOB_URL: string; CRON_SECRET: string };
export default {
  async scheduled(_event:unknown,env:SchedulerEnvironment){
    if(!env.CRON_SECRET)throw new Error("CRON_SECRET is not configured");
    const response=await fetch(env.ORDER_JOB_URL,{method:"POST",headers:{Authorization:`Bearer ${env.CRON_SECRET}`},signal:AbortSignal.timeout(50000)});
    if(!response.ok)throw new Error(`Order scheduler returned HTTP ${response.status}`);
  },
  fetch(){return new Response("SproutEssence reminder scheduler",{status:200});},
};
