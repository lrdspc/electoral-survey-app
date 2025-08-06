-- Create surveys table
create table surveys (
  id uuid default gen_random_uuid() primary key,
  title varchar(255) not null,
  description text,
  city varchar(100),
  neighborhoods jsonb,
  sample_size integer,
  deadline timestamp with time zone,
  created_at timestamp with time zone default now(),
  status varchar(20) default 'draft' check (status in ('draft', 'active', 'paused', 'completed'))
);

-- Create questions table
create table questions (
  id uuid default gen_random_uuid() primary key,
  survey_id uuid references surveys(id) on delete cascade,
  question_text text not null,
  question_type varchar(20) check (question_type in ('multiple_choice', 'open_ended', 'scale')),
  options jsonb,
  required boolean default false,
  "order" integer,
  created_at timestamp with time zone default now()
);

-- Create interviewers table
create table interviewers (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade,
  name varchar(255) not null,
  email varchar(255) unique,
  phone varchar(20),
  assigned_surveys jsonb,
  created_at timestamp with time zone default now()
);

-- Create responses table
create table responses (
  id uuid default gen_random_uuid() primary key,
  survey_id uuid references surveys(id) on delete cascade,
  interviewer_id uuid references interviewers(id) on delete cascade,
  answers jsonb,
  location geography(POINT, 4326),
  submitted_at timestamp with time zone default now(),
  synced boolean default false
);

-- Create locations table
create table locations (
  id uuid default gen_random_uuid() primary key,
  survey_id uuid references surveys(id) on delete cascade,
  area geography(POLYGON, 4326),
  priority integer default 0
);

-- Create messages table
create table messages (
  id uuid default gen_random_uuid() primary key,
  from_user_id uuid references auth.users(id) on delete cascade,
  to_user_id uuid references auth.users(id) on delete cascade,
  survey_id uuid references surveys(id) on delete cascade,
  content text not null,
  sent_at timestamp with time zone default now(),
  read boolean default false
);

-- Enable RLS (Row Level Security)
alter table surveys enable row level security;
alter table questions enable row level security;
alter table interviewers enable row level security;
alter table responses enable row level security;
alter table locations enable row level security;
alter table messages enable row level security;

-- Create indexes for better performance
create index idx_questions_survey_id on questions(survey_id);
create index idx_responses_survey_id on responses(survey_id);
create index idx_responses_interviewer_id on responses(interviewer_id);
create index idx_locations_survey_id on locations(survey_id);
create index idx_messages_from_user_id on messages(from_user_id);
create index idx_messages_to_user_id on messages(to_user_id);
create index idx_messages_survey_id on messages(survey_id);

-- Grant permissions for authenticated users
grant usage on schema public to authenticated;
grant all on surveys to authenticated;
grant all on questions to authenticated;
grant all on interviewers to authenticated;
grant all on responses to authenticated;
grant all on locations to authenticated;
grant all on messages to authenticated;
