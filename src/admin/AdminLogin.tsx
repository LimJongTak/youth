import { useState, type FormEvent } from "react";
import { FirebaseError } from "firebase/app";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "../lib/firebase";
import { toAuthEmail } from "../lib/authEmail";
import { ensureFontAwesomeLoaded } from "../lib/loadFontAwesome";
import { PasswordInput } from "./ui/PasswordInput";
import ui from "./ui/ui.module.scss";
import styles from "./AdminLogin.module.scss";

ensureFontAwesomeLoaded();

interface AdminLoginProps {
	onExit: () => void;
}

function loginErrorMessage(error: unknown): string {
	const code = error instanceof FirebaseError ? error.code : "";
	if (code === "auth/network-request-failed") {
		return "인터넷 연결이 불안정해요. 연결을 확인하고 다시 시도해주세요.";
	}
	if (code === "auth/too-many-requests") {
		return "로그인을 여러 번 실패해 잠시 막혔어요. 몇 분 뒤에 다시 시도해주세요.";
	}
	return "아이디 또는 비밀번호가 올바르지 않습니다.";
}

// 관리자/매니저 구분은 로그인 후 계정에 저장된 권한으로 자동 결정되므로,
// 로그인 화면에서 따로 고르게 하지 않는다.
export function AdminLogin({ onExit }: AdminLoginProps) {
	const [username, setUsername] = useState("");
	const [password, setPassword] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [submitting, setSubmitting] = useState(false);

	async function handleSubmit(event: FormEvent) {
		event.preventDefault();
		setError(null);
		setSubmitting(true);
		try {
			await signInWithEmailAndPassword(auth, toAuthEmail(username), password);
		} catch (err) {
			setError(loginErrorMessage(err));
		} finally {
			setSubmitting(false);
		}
	}

	return (
		<div className={styles.page}>
			<div className={styles.card}>
				<p className={styles.brand}>청년도약 인재양성 부트캠프</p>
				<h1 className={styles.title}>관리자 콘솔 로그인</h1>

				<form className={ui.stack} onSubmit={handleSubmit}>
					<div className={ui.field}>
						<label htmlFor="login-id">아이디</label>
						<input
							id="login-id"
							type="text"
							required
							autoFocus
							autoComplete="username"
							autoCapitalize="none"
							spellCheck={false}
							value={username}
							onChange={(e) => setUsername(e.target.value)}
						/>
					</div>
					<div className={ui.field}>
						<label htmlFor="login-password">비밀번호</label>
						<PasswordInput
							id="login-password"
							autoComplete="current-password"
							value={password}
							onChange={setPassword}
						/>
					</div>
					{error && (
						<p className={ui.errorText} role="alert">
							{error}
						</p>
					)}
					<button className={`${ui.btn} ${ui.primary} ${styles.submit}`} type="submit" disabled={submitting}>
						{submitting ? "로그인 중..." : "로그인"}
					</button>
				</form>
				<p className={styles.help}>
					계정이 없거나 비밀번호를 잊었다면 사업단의 관리자에게 문의해주세요.
				</p>
				<button type="button" className={styles.back} onClick={onExit}>
					<i className="fas fa-arrow-left" aria-hidden="true" /> 공개 사이트로 돌아가기
				</button>
			</div>
		</div>
	);
}
