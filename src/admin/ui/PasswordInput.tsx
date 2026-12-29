import { useState } from "react";
import ui from "./ui.module.scss";

interface PasswordInputProps {
	id: string;
	value: string;
	onChange: (value: string) => void;
	autoComplete: "current-password" | "new-password";
	minLength?: number;
}

/** 눈 모양 버튼으로 입력한 비밀번호를 확인할 수 있는 입력칸. */
export function PasswordInput({ id, value, onChange, autoComplete, minLength }: PasswordInputProps) {
	const [visible, setVisible] = useState(false);
	return (
		<div className={ui.inputWithButton}>
			<input
				id={id}
				type={visible ? "text" : "password"}
				required
				minLength={minLength}
				autoComplete={autoComplete}
				value={value}
				onChange={(e) => onChange(e.target.value)}
			/>
			<button
				type="button"
				className={ui.iconBtn}
				aria-label={visible ? "비밀번호 숨기기" : "비밀번호 보기"}
				title={visible ? "비밀번호 숨기기" : "비밀번호 보기"}
				onClick={() => setVisible((v) => !v)}
			>
				<i className={`fas ${visible ? "fa-eye-slash" : "fa-eye"}`} />
			</button>
		</div>
	);
}
