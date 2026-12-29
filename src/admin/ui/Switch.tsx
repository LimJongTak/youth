import ui from "./ui.module.scss";

interface SwitchProps {
	label: string;
	hint: string;
	checked: boolean;
	onChange: (checked: boolean) => void;
}

export function Switch({ label, hint, checked, onChange }: SwitchProps) {
	return (
		<label className={ui.switchRow}>
			<input
				type="checkbox"
				role="switch"
				checked={checked}
				onChange={(e) => onChange(e.target.checked)}
			/>
			<span className={ui.switchTrack} aria-hidden="true" />
			<span>
				<strong>{label}</strong>
				<span className={ui.hint}>{hint}</span>
			</span>
		</label>
	);
}
