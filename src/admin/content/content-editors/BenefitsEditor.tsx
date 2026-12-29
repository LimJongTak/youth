import { useSectionDraft } from "./useSectionDraft";
import { AddButton, ItemCard, SaveBar, TextField } from "./Field";
import { IconPicker } from "./IconPicker";
import { StringList } from "./StringList";
import type { BenefitCard } from "../../../types/siteContent";
import styles from "./shared.module.scss";

// "참여 혜택" 섹션(혜택 탭의 카드들) 편집 폼.
function emptyBenefit(): BenefitCard {
	return {
		icon: "fa-star",
		title: "",
		items: [""],
	};
}

function removeBlankItems(benefits: BenefitCard[]): BenefitCard[] {
	return benefits.map((b) => ({ ...b, items: b.items.filter((item) => item.trim()) }));
}

export function BenefitsEditor() {
	const { draft, setDraft, state } = useSectionDraft("benefits", removeBlankItems);

	function updateBenefit(index: number, patch: Partial<BenefitCard>) {
		setDraft(draft.map((b, i) => (i === index ? { ...b, ...patch } : b)));
	}

	return (
		<>
			<div className={styles.items}>
				{draft.map((benefit, index) => (
					<ItemCard
						key={index}
						title={benefit.title || `혜택 카드 ${index + 1}`}
						items={draft}
						index={index}
						onChange={setDraft}
					>
						<TextField
							label="카드 제목"
							placeholder="예: 취업 지원"
							value={benefit.title}
							onChange={(title) => updateBenefit(index, { title })}
						/>
						<IconPicker value={benefit.icon} onChange={(icon) => updateBenefit(index, { icon })} />
						<StringList
							label="혜택 내용"
							placeholder="예: 모의면접·1:1 컨설팅"
							addLabel="내용 추가"
							items={benefit.items}
							onChange={(items) => updateBenefit(index, { items })}
						/>
					</ItemCard>
				))}
				<AddButton label="혜택 카드 추가" onClick={() => setDraft([...draft, emptyBenefit()])} />
			</div>
			<SaveBar state={state} />
		</>
	);
}
