# 이솝우화로 만나는 나

직업·진로 상담과 교육 과정 안내에서 대화를 시작하기 위한 24문항 성향 검사입니다. 네 가지 선호 쌍으로 16개 유형을 표시하고 이솝우화의 인물과 연결합니다. 결과에는 응답 분포와 함께 생각해 볼 질문이 나옵니다.

## 바로 실행하기

1. ZIP을 풀고 터미널에서 `aesop-personality` 폴더로 이동합니다.
2. Python 3가 있다면 아래 명령을 실행합니다. 사이트에 필요한 글꼴과 이미지는 프로젝트 안에 들어 있습니다.

   ```sh
   python3 -m http.server 8000
   ```

   Windows에서는 `py -m http.server 8000`도 사용할 수 있습니다.

3. 브라우저에서 [http://localhost:8000/](http://localhost:8000/)을 엽니다. 기본 진입점은 `index.html`입니다.
4. **성향 검사**에서 이름 또는 닉네임, 소속(선택), 검사일을 입력합니다. 자발적 참여와 브라우저 저장 안내를 확인한 뒤 문항에 답합니다. 두 번 검사한 후 **회차 비교**에서 같은 별칭이나 다른 별칭의 기록을 고릅니다.

로컬 서버를 쓰면 홈과 하위 페이지가 같은 사이트 주소의 저장소를 공유합니다. 기록은 브라우저·프로필·사이트 주소별로 저장됩니다. 로컬 서버에서 저장한 기록은 GitHub Pages 주소에서 별도로 시작합니다. 공용 기기에서는 실명 대신 별칭을 사용하고 회차 비교에서 필요한 기록을 삭제할 수 있습니다. 검사 결과는 상담 대화용이며 문항의 신뢰도와 타당도는 검증하지 않았습니다.

입력한 기본 정보는 검사 완료 시 결과와 함께 브라우저에 저장되며 결과 보기와 회차 비교에 표시됩니다. **우화 인물** 메뉴에서는 검사 전에 16가지 유형을 둘러볼 수 있습니다.

## GitHub Pages 배포

배포 대상은 [dltthgus/aesop-mbti](https://github.com/dltthgus/aesop-mbti)입니다. 게시 분기는 `gh-pages`, 게시 경로는 `/ (root)`입니다.

1. 새로 배포하거나 수정할 때 저장소의 `gh-pages` 브랜치를 체크아웃합니다. 복제 후 해당 브랜치가 없다면 기존 변경사항을 확인한 뒤 만들 수 있습니다.
2. 압축을 해제한 프로젝트 **폴더 안의 내용**을 브랜치 루트에 복사합니다. `index.html`과 숨김 파일 `.nojekyll`이 브랜치 루트에 있도록 확인합니다.
3. 필요한 파일을 커밋하고 `gh-pages` 브랜치에 푸시합니다.
4. GitHub에서 **Settings → Pages → Build and deployment**의 Source를 **Deploy from a branch**로 선택합니다. Branch는 **gh-pages**, 폴더는 **/ (root)**로 설정하고 저장합니다.
5. 배포가 완료되면 Pages에 표시된 주소에서 홈, 검사, 결과, 비교 페이지를 열어 봅니다. 해당 저장소의 기본 주소는 [https://dltthgus.github.io/aesop-mbti/](https://dltthgus.github.io/aesop-mbti/)입니다.

## Supabase 연결

기본 설정에서는 사이트에 Supabase URL이나 키가 필요 없습니다. 연결한 뒤에도 학생 검사는 현재 브라우저에서 작동하며, 관리자가 선택하고 전송한 회차만 Supabase에 보관합니다. 관리자 화면은 담당자 계정으로 로그인하여 본인 계정에서 전송한 최근 기록 100건을 표시합니다.

1. Supabase에서 프로젝트를 만든 뒤 **SQL Editor**에서 [sql/supabase.sql](sql/supabase.sql)을 실행합니다. 승인된 관리자 목록, 결과 테이블, 접근 정책이 생성됩니다.
2. Supabase **Authentication → Users**에서 이메일·비밀번호 관리자 계정을 만들고 User UID를 복사합니다. SQL 파일 마지막에 있는 관리자 등록 예시의 UUID를 그 값으로 바꾸고 해당 INSERT 문을 실행합니다.
3. 대시보드 **Connect** 또는 **Settings → API Keys**에서 HTTPS 프로젝트 URL과 `sb_publishable_`로 시작하는 공개 키를 찾습니다. [js/supabase-config.js](js/supabase-config.js)를 아래처럼 수정합니다.

   ```js
   // 아래의 예시 URL과 키를 Supabase 프로젝트의 값으로 바꿉니다.
   window.FableSupabaseConfig = {
     enabled: true,
     url: "https://프로젝트주소.supabase.co",
     publishableKey: "sb_publishable_여기에공개키"
   };
   ```

4. 비밀 키(`sb_secret_`, `service_role`)와 관리자 비밀번호는 Supabase 대시보드에서 관리하세요. 공개 저장소에는 브라우저용 공개 키만 넣습니다. 관리 화면은 활성화된 경우에만 버전을 고정한 Supabase 공개 SDK를 CDN에서 받아옵니다.
5. 기존 브라우저에서 검사 한 건을 완료합니다. 하단 **관리자** 화면에서 로그인한 뒤 전송할 회차와 안내·동의 확인란을 선택하고 **선택한 기록 전송**을 누릅니다. 오른쪽 목록에 결과가 표시되면 연결이 완료됩니다.
6. 로컬에서 연결을 확인하고 설정 파일을 `gh-pages`에 반영합니다. 관리자 세션은 현재 탭에서만 유지되고 새로고침하면 다시 로그인합니다.

Supabase에는 별칭, 완료 시각, 유형, 축별 합계와 기록 식별자를 저장합니다. 학생의 로그인이나 개별 응답은 수집하지 않습니다. 브라우저의 기록 삭제와 Supabase에 저장된 사본은 별도로 관리됩니다. Supabase 보관 기록을 삭제해야 할 때는 프로젝트 소유자가 대시보드에서 해당 관리자 ID와 회차 ID를 확인한 뒤 처리할 수 있습니다. 관리자 권한을 제거할 때는 `aesop_admins`에서 해당 UID 행을 제거합니다.

## 폴더와 파일

| 경로 | 역할 |
| --- | --- |
| `index.html` | 홈, 상단 메뉴, 검사 시작 버튼 |
| `sub/quiz.html` | 기본 정보 입력, 저장 안내 확인, 24문항, 동점 확인 |
| `sub/result.html` | 유형·우화 인물, 축별 분포, 상담 질문 |
| `sub/compare.html` | 두 회차 비교, 로컬 결과 열기와 삭제 |
| `sub/references.html` | 검사·채점 근거, 16개 배정 이유, 출처와 제작 내역 |
| `sub/admin.html` | Supabase 설정 시 관리자 로그인, 선택 전송과 조회 |
| `sub/characters.html`, `js/characters.js` | 우화 인물의 16개 유형 카드와 원문 링크 |
| `css/site.css` | 색상·글꼴·카드·메뉴·모바일 레이아웃 |
| `js/data.js` | 네 가지 선호 쌍, 문항, 동점 질문, 인물과 원문 |
| `js/store.js` | 채점 및 로컬 저장·조회·삭제 |
| `js/view.js` | 결과·비교 화면의 점수 표시 |
| `js/quiz.js`, `js/result.js`, `js/compare.js` | 검사, 결과, 회차 비교 화면 동작 |
| `js/references.js` | 참고문헌 화면에 우화 배정 목록 표시 |
| `js/admin.js`, `js/supabase-config.js` | 관리자 화면 동작과 연결 설정 |
| `img/fable-hero.webp`, `img/fable-portraits-01.webp`–`04.webp` | 홈 그림과 같은 그림체로 제작한 16개 인물 삽화 |
| `fonts/NanumGothic-Regular.woff2`, `fonts/NanumGothic-ExtraBold.woff2` | 나눔고딕 본문·제목 글꼴 |
| `fonts/OFL.txt` | 나눔고딕 글꼴 라이선스 |
| `sql/supabase.sql` | Supabase 결과 저장 스키마와 관리자 접근 정책 |
| `.nojekyll` | GitHub Pages에서 정적 파일을 그대로 서비스 |
| `README.md`, `TEST-RESULTS.md` | 운영 방법 및 테스트·개선 기록 |

색상을 수정하려면 `css/site.css`의 `:root`를 보세요. 문구와 우화 배정은 `js/data.js`에서 바꿀 수 있습니다. 문항 수, 점수 방향, 데이터 구조처럼 기존 기록의 의미가 달라지는 변경은 채점 버전과 저장·SQL 구조를 함께 검토해야 합니다.
