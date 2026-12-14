-- deartintsanta_users는 auth.users(id)를 참조하므로 백업을 그대로 insert할 수 없다.
-- 1) 새 프로젝트에서 tintsanta@naver.com 으로 가입(또는 Dashboard > Authentication > Add user)
-- 2) 가입 트리거가 deartintsanta_users 행을 만들면, 아래를 실행해 기존 관리자 정보를 복원한다.
update public.deartintsanta_users
set role = '관리자', full_name = 'Admin'
where email = 'tintsanta@naver.com';
