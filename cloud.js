/* LIFEBOUND online connector. Requires public Supabase project URL and publishable/anon key.
   No service role / secret keys are stored, and battle state is changed only by server-side RPCs. */
window.Cloud = {
  client: null, user: null, player: null, activeBattle: null, activeDuo: null, stepToday: null, channel: null, leaderboard: [], communityQuests: [],
  config() { const a=window.LIFEBOUND_CONFIG||{}; let b={};try{b=JSON.parse(localStorage.getItem('lifebound-cloud-config')||'{}')}catch{};return {...a,...b}},
  isConfigured() { const {url,publishableKey}=this.config();return /^https:\/\/[^/]+\.supabase\.co\/?$/.test(url||'') && !!publishableKey?.trim() },
  async init() {
    if (!this.isConfigured()) return false;
    try {
      if (!this.client) {
        let mod=await import('https://esm.sh/@supabase/supabase-js@2.95.0');
        let {url,publishableKey}=this.config();
        this.client=mod.createClient(url,publishableKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
        this.client.auth.onAuthStateChange((_event,session)=>{this.user=session?.user||null;if(window.onCloudUpdate) setTimeout(window.onCloudUpdate,0)});
      }
      let {data,error}=await this.client.auth.getSession();if(error)throw error;
      this.user=data.session?.user||null;
      if(this.user){await this.refreshPlayer();await Promise.allSettled([this.fetchLeaderboard(),this.fetchCommunity()]);}
      return true;
    } catch(e){this.error=String(e.message||e);return false}
  },
  async login(email) {
    if(!this.client && !await this.init())throw Error('Configure Supabase before signing in');
    const {error}=await this.client.auth.signInWithOtp({email,emailRedirectTo:location.origin+location.pathname});
    if(error)throw error;
  },
  async logout(){await this.client?.auth.signOut();this.user=null;this.player=null;this.activeBattle=null;this.activeDuo=null;this.unwatch()},
  async refreshPlayer(){if(!this.user)return null;let {data,error}=await this.client.rpc('my_player');if(error)throw error;this.player=data;
    const utc=new Date().toISOString().slice(0,10);
    let row=await this.client.from('step_claims').select('best_steps,xp_awarded').eq('player_id',this.user.id).eq('day',utc).maybeSingle();
    this.stepToday=row.data||null;
    return data},
  async profileEdit(handle,kin){if(!this.user)throw Error('Sign in first');const {error}=await this.client.from('players').update({handle,kin}).eq('id',this.user.id);if(error)throw error;return this.refreshPlayer()},
  async rpc(name,params={}) {if(!this.user)throw Error('Sign in first');const {data,error}=await this.client.rpc(name,params);if(error)throw error;return data},
  async fetchLeaderboard(){if(!this.user)return [];const {data,error}=await this.client.rpc('kin_leaderboard');if(error)throw error;this.leaderboard=data||[];return this.leaderboard},
  async fetchCommunity(){if(!this.user)return [];const {data,error}=await this.client.from('community_quests').select('id,name,category,mode,created_at').eq('is_visible',true).order('created_at',{ascending:false}).limit(60);if(error)throw error;this.communityQuests=data||[];return this.communityQuests},
  async publishQuest(name,category,mode){let r=await this.rpc('publish_community_quest',{p_name:name,p_category:category,p_mode:mode});await this.fetchCommunity();return r},
  async reportQuest(id){await this.rpc('report_community_quest',{p_id:Number(id)});await this.fetchCommunity()},
  async claimQuest(quest,bonus=0){const p=await this.rpc('claim_quest',{p_quest:quest,p_bonus:bonus});this.player=p;return p},
  async claimSteps(steps){const p=await this.rpc('claim_steps',{p_steps:steps});this.player=p;return p},
  async feed(){const p=await this.rpc('feed_kin');this.player=p;return p},
  async care(action){const p=await this.rpc('care_kin',{p_action:action});this.player=p;return p},
  async setStepGoal(goal){if(!this.user)throw Error('Sign in first');const {error}=await this.client.from('players').update({step_goal:goal}).eq('id',this.user.id);if(error)throw error;return this.refreshPlayer()},
  async battleCreate(kin){this.activeBattle=await this.rpc('create_battle',{p_kin:kin});this.watch('battles',this.activeBattle.id);return this.activeBattle},
  async battleJoin(code,kin){this.activeBattle=await this.rpc('join_battle',{p_code:code,p_kin:kin});this.watch('battles',this.activeBattle.id);return this.activeBattle},
  async battleMove(move){if(!this.activeBattle)throw Error('Choose an online battle');this.activeBattle=await this.rpc('play_battle_turn',{p_code:this.activeBattle.code,p_move:move});return this.activeBattle},
  async duoCreate(kind){this.activeDuo=await this.rpc('create_duo',{p_kind:kind});this.watch('duos',this.activeDuo.id);return this.activeDuo},
  async duoJoin(code){this.activeDuo=await this.rpc('join_duo',{p_code:code});this.watch('duos',this.activeDuo.id);return this.activeDuo},
  async duoCheck(){if(!this.activeDuo)throw Error('Choose a duo adventure');this.activeDuo=await this.rpc('checkin_duo',{p_code:this.activeDuo.code});return this.activeDuo},
  watch(table,id){if(!this.client)return;this.unwatch();this.channel=this.client.channel('lifebound-'+table+'-'+id).on('postgres_changes',{event:'UPDATE',schema:'public',table,filter:'id=eq.'+id},payload=>{
    if(table==='battles')this.activeBattle=payload.new;
    if(table==='duos')this.activeDuo=payload.new;
    if(window.onCloudUpdate)window.onCloudUpdate();
  }).subscribe();},
  unwatch(){if(this.client&&this.channel)this.client.removeChannel(this.channel);this.channel=null},
  async checkActive(){if(!this.client||!this.user)return;
    let b=this.activeBattle,d=this.activeDuo;
    if(b){const {data,error}=await this.client.from('battles').select('*').eq('id',b.id).single();if(!error&&data)this.activeBattle=data}
    if(d){const {data,error}=await this.client.from('duos').select('*').eq('id',d.id).single();if(!error&&data)this.activeDuo=data}
  }
};
