// Work Office Points: the rules live in the database (private.points_rules) and arrive here through get_rewards().

export type PointsRules = {
  first_site: number; publish: number; publish_max: number;
  referral: number; referred: number; referral_max: number;
  team_join: number; team_join_max: number;
  feedback: number; feedback_days: number;
  website_slot_cost: number; website_slot_max: number;
  ai_boost_cost: number; ai_boost_amount: number; ai_boost_max: number;
  plan_upgrade_cost: number; plan_upgrade_days: number; plan_upgrade_plan: string; plan_upgrade_max_days: number;
};
export type PointsEvent = { id: string; kind: string; points: number; note: string | null; created_at: string };
export type Rewards = {
  rules: PointsRules; balance: number; earned: number; code: string;
  first_site: boolean; published: number; team_joins: number; friends_joined: number; friends_rewarded: number;
  next_feedback_reward: string | null; website_slots: number; ai_boosts_this_month: number; can_redeem: boolean;
  /** The workspace's plan, and when Business bought with points runs out (null if it isn't on points time). */
  plan_id: string; points_plan_until: string | null;
  events: PointsEvent[];
};

export const REFERRAL_COOKIE = "caspa_ref";
export const REFERRAL_RE = /^[a-z0-9]{6,12}$/;
export const FEEDBACK_KINDS = { idea: "An idea", problem: "Something's not working", love: "Something I love", other: "Something else" } as const;
export type FeedbackKind = keyof typeof FEEDBACK_KINDS;

/** "1,250" */
export const fmtPoints = (n: number) => n.toLocaleString("en-GB");
