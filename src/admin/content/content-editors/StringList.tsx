import ui from "../../ui/ui.module.scss";
import { AddButton } from "./Field";
import styles from "./shared.module.scss";

// "혜택 목록"처럼 단순 문자열 여러 개를 추가/수정/삭제하는 입력 컴포넌트.

interface StringListProps {
	label: string;
	items: string[];
	onChange: (items: string[]) => void;
	placeholder?: string;
	addLabel?: string;
}

export function StringList({ label, items, onChange, placeholder, addLabel = "항목 추가" }: StringListProps) {
	return (
		<div className={ui.field} role="group" aria-label={label}>
			{label}
			{items.map((item, index) => (
				<div className={ui.inputWithButton} key={index}>
					<input
						value={item}
						aria-label={`${label} ${index + 1}`}
						placeholder={placeholder}
						onChange={(e) => onChange(items.map((it, i) => (i === index ? e.target.value : it)))}
					/>
					<button
						type="button"
						className={`${ui.iconBtn} ${ui.danger}`}
						title="삭제"
						aria-label={`${label} ${index + 1} 삭제`}
						onClick={() => onChange(items.filter((_, i) => i !== index))}
					>
						<i className="fas fa-trash" />
					</button>
				</div>
			))}
			<div className={styles.items}>
				<AddButton label={addLabel} onClick={() => onChange([...items, ""])} />
			</div>
		</div>
	);
}
