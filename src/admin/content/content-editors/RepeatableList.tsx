import ui from "../../ui/ui.module.scss";
import { AddButton, ItemCard, TextAreaField, TextField } from "./Field";
import styles from "./shared.module.scss";

// 체크리스트/여정/신청단계처럼 "같은 모양의 항목이 여러 개" 있는 콘텐츠를
// 필드 스펙만 넘겨주면 추가·수정·순서 변경·삭제 UI를 공통으로 만들어주는
// 컴포넌트.

interface FieldSpec<T> {
	key: keyof T;
	label: string;
	placeholder?: string;
	type?: "text" | "textarea";
}

interface RepeatableListProps<T> {
	items: T[];
	onChange: (items: T[]) => void;
	fields: FieldSpec<T>[];
	emptyItem: () => T;
	itemLabel: (item: T, index: number) => string;
	addLabel: string;
	/** 짧은 입력칸들을 한 줄에 나란히 배치. */
	inline?: boolean;
}

export function RepeatableList<T extends object>({
	items,
	onChange,
	fields,
	emptyItem,
	itemLabel,
	addLabel,
	inline,
}: RepeatableListProps<T>) {
	return (
		<div className={styles.items}>
			{items.map((item, index) => (
				<ItemCard
					key={index}
					title={itemLabel(item, index)}
					items={items}
					index={index}
					onChange={onChange}
				>
					<div className={inline ? ui.grid : styles.items}>
						{fields.map((field) => {
							const Input = field.type === "textarea" ? TextAreaField : TextField;
							return (
								<Input
									key={String(field.key)}
									label={field.label}
									placeholder={field.placeholder}
									value={String(item[field.key] ?? "")}
									onChange={(value) =>
										onChange(items.map((it, i) => (i === index ? { ...it, [field.key]: value } : it)))
									}
								/>
							);
						})}
					</div>
				</ItemCard>
			))}
			<AddButton label={addLabel} onClick={() => onChange([...items, emptyItem()])} />
		</div>
	);
}
