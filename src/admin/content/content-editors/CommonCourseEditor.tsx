import { useSectionDraft } from "./useSectionDraft";
import { SaveBar, TextField } from "./Field";
import { StringList } from "./StringList";
import type { CommonCourse } from "../../../types/siteContent";
import styles from "./shared.module.scss";

// 커리큘럼의 "공통과정" 편집 폼. 과목은 "과목A · 과목B" 문구 하나로
// 저장되므로(lib/curriculum.ts가 다시 나눠 씀), 여기서만 목록으로 풀어 보여준다.
const SEPARATOR = "·";

function removeBlankSubjects(value: CommonCourse): CommonCourse {
	const subjects = value.desc.split(SEPARATOR).map((s) => s.trim());
	return { ...value, desc: subjects.filter(Boolean).join(` ${SEPARATOR} `) };
}

// 구분점 양옆에 붙인 공백 하나씩만 떼어낸다 — 전체를 trim하면 입력 중인
// 띄어쓰기까지 지워진다.
function splitSubjects(desc: string): string[] {
	return desc
		.split(SEPARATOR)
		.map((s, i, all) => (i > 0 ? s.replace(/^ /, "") : s).replace(i < all.length - 1 ? / $/ : /$^/, ""));
}

export function CommonCourseEditor() {
	const { draft, setDraft, state } = useSectionDraft("commonCourse", removeBlankSubjects);

	return (
		<>
			<div className={styles.items}>
				<TextField
					label="제목"
					value={draft.title}
					onChange={(title) => setDraft({ ...draft, title })}
				/>
				<StringList
					label="공통 과목"
					placeholder="예: 데이터 과학의 이해"
					addLabel="과목 추가"
					items={splitSubjects(draft.desc)}
					onChange={(subjects) => setDraft({ ...draft, desc: subjects.join(` ${SEPARATOR} `) })}
				/>
			</div>
			<SaveBar state={state} />
		</>
	);
}
