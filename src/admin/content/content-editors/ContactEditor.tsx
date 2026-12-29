import { useSectionDraft } from "./useSectionDraft";
import { SaveBar, TextField, UrlField } from "./Field";
import styles from "./shared.module.scss";

// 문의처(기관명/이메일/주소/카카오톡·공식 페이지 링크) 편집 폼.
export function ContactEditor() {
	const { draft, setDraft, state } = useSectionDraft("contact");

	return (
		<>
			<div className={styles.items}>
				<TextField label="기관명" value={draft.org} onChange={(org) => setDraft({ ...draft, org })} />
				<TextField
					label="이메일"
					type="email"
					value={draft.email}
					onChange={(email) => setDraft({ ...draft, email })}
				/>
				<TextField
					label="주소"
					value={draft.address}
					onChange={(address) => setDraft({ ...draft, address })}
				/>
				<UrlField
					label="카카오톡 오픈채팅 링크"
					hint="사이트의 모든 카카오톡 문의 버튼이 이 주소로 연결돼요."
					value={draft.kakaoUrl}
					onChange={(kakaoUrl) => setDraft({ ...draft, kakaoUrl })}
				/>
				<UrlField
					label="공식 홈페이지 링크"
					value={draft.officialUrl}
					onChange={(officialUrl) => setDraft({ ...draft, officialUrl })}
				/>
			</div>
			<SaveBar state={state} />
		</>
	);
}
