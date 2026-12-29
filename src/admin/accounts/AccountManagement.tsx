import { useEffect, useState, type FormEvent } from "react";
import { collection, doc, onSnapshot, setDoc } from "firebase/firestore";
import { db } from "../../lib/firebase";
import { toAuthEmail } from "../../lib/authEmail";
import type { AppUser, Role } from "../../types/user";
import { roleLabel } from "../../types/user";
import { Modal } from "../ui/Modal";
import { PasswordInput } from "../ui/PasswordInput";
import { useFeedback } from "../ui/feedback";
import ui from "../ui/ui.module.scss";
import styles from "./AccountManagement.module.scss";

// 관리자 "계정 관리" 화면 — 관리자만 접근 가능. 새 관리자/매니저 계정을
// 만들고 기존 계정 목록을 확인한다.

const ROLE_DESC: Record<Role, string> = {
	manager: "과정, 일정, 페이지 문구를 관리하고 통계를 볼 수 있어요",
	admin: "매니저가 하는 일에 더해 계정도 만들 수 있어요",
};

export function AccountManagement({ currentUid }: { currentUid: string }) {
	const [accounts, setAccounts] = useState<AppUser[] | null>(null);
	const [failed, setFailed] = useState(false);
	const [creating, setCreating] = useState(false);

	useEffect(() => {
		return onSnapshot(
			collection(db, "users"),
			(snapshot) => {
				setAccounts(
					snapshot.docs
						.map((d) => ({
							uid: d.id,
							username: d.data().username as string,
							role: d.data().role as Role,
						}))
						.sort((a, b) => a.role.localeCompare(b.role) || a.username.localeCompare(b.username)),
				);
			},
			() => setFailed(true),
		);
	}, []);

	return (
		<>
			<div className={ui.toolbar}>
				<span className={styles.count}>계정 {accounts?.length ?? "-"}개</span>
				<span className={ui.spacer} />
				<button type="button" className={`${ui.btn} ${ui.primary}`} onClick={() => setCreating(true)}>
					<i className="fas fa-plus" aria-hidden="true" />
					계정 추가
				</button>
			</div>

			<div className={ui.tableWrap}>
				{accounts ? (
					<table className={ui.table}>
						<thead>
							<tr>
								<th>아이디</th>
								<th>권한</th>
								<th>할 수 있는 일</th>
							</tr>
						</thead>
						<tbody>
							{accounts.map((account) => (
								<tr key={account.uid}>
									<td>
										<strong>{account.username}</strong>
										{account.uid === currentUid && (
											<span className={`${ui.badge} ${styles.me}`}>내 계정</span>
										)}
									</td>
									<td>
										<span className={`${ui.badge} ${account.role === "admin" ? ui.badgeAccent : ""}`}>
											{roleLabel[account.role]}
										</span>
									</td>
									<td>{ROLE_DESC[account.role]}</td>
								</tr>
							))}
						</tbody>
					</table>
				) : (
					<p className={ui.loading}>
						{failed ? "계정 목록을 불러오지 못했어요. 새로고침해주세요." : "계정 목록을 불러오는 중이에요"}
					</p>
				)}
			</div>

			{creating && <AccountForm onClose={() => setCreating(false)} />}
		</>
	);
}

function AccountForm({ onClose }: { onClose: () => void }) {
	const { toast } = useFeedback();
	const [username, setUsername] = useState("");
	const [password, setPassword] = useState("");
	const [role, setRole] = useState<Role>("manager");
	const [error, setError] = useState<string | null>(null);
	const [submitting, setSubmitting] = useState(false);

	async function handleSubmit(event: FormEvent) {
		event.preventDefault();
		setError(null);
		setSubmitting(true);
		try {
			const id = username.trim();
			const apiKey = import.meta.env.VITE_FIREBASE_API_KEY as string;
			// Firebase Auth SDK의 createUserWithEmailAndPassword를 안 쓰고
			// REST API를 직접 호출 — SDK를 쓰면 새로 만든 계정으로 브라우저가
			// 자동 로그인되면서 지금 작업 중인 관리자 본인의 세션이 끊긴다.
			// REST 호출은 관리자의 로그인 세션을 그대로 유지해준다.
			const res = await fetch(
				`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${apiKey}`,
				{
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({
						email: toAuthEmail(id),
						password,
						returnSecureToken: true,
					}),
				},
			);
			const data = await res.json();
			if (!res.ok) {
				const message: string = data?.error?.message ?? "";
				if (message.startsWith("EMAIL_EXISTS")) {
					setError("이미 있는 아이디예요. 다른 아이디를 입력해주세요.");
				} else if (message.startsWith("WEAK_PASSWORD")) {
					setError("비밀번호는 6자 이상이어야 해요.");
				} else {
					setError("계정을 만들지 못했어요. 잠시 후 다시 시도해주세요.");
				}
				return;
			}
			await setDoc(doc(db, "users", data.localId), { username: id, role });
			toast(`${roleLabel[role]} 계정을 만들었어요: ${id}`);
			onClose();
		} catch (err) {
			console.error(err);
			setError("계정을 만들지 못했어요. 인터넷 연결을 확인하고 다시 시도해주세요.");
		} finally {
			setSubmitting(false);
		}
	}

	return (
		<Modal title="계정 추가" small onClose={() => !submitting && onClose()}>
			<form className={ui.stack} onSubmit={handleSubmit}>
				<div className={ui.field}>
					<label htmlFor="account-id">아이디</label>
					<input
						id="account-id"
						type="text"
						required
						pattern="\s*[A-Za-z0-9._\-]+\s*"
						title="영문, 숫자, 마침표, 밑줄, 하이픈만 쓸 수 있어요"
						autoComplete="off"
						autoCapitalize="none"
						spellCheck={false}
						value={username}
						onChange={(e) => setUsername(e.target.value)}
					/>
					<p className={ui.hint}>영문과 숫자로 만들어주세요. 띄어쓰기는 쓸 수 없어요.</p>
				</div>
				<div className={ui.field}>
					<label htmlFor="account-password">비밀번호</label>
					<PasswordInput
						id="account-password"
						autoComplete="new-password"
						minLength={6}
						value={password}
						onChange={setPassword}
					/>
					<p className={ui.hint}>
						6자 이상이어야 해요. 만든 뒤에는 다시 볼 수 없으니 사용할 분에게 꼭 전달해주세요.
					</p>
				</div>
				<fieldset className={styles.roles}>
					<legend>권한</legend>
					{(["manager", "admin"] as const).map((key) => (
						<label key={key}>
							<input type="radio" name="role" checked={role === key} onChange={() => setRole(key)} />
							<span>
								<strong>{roleLabel[key]}</strong>
								<small>{ROLE_DESC[key]}</small>
							</span>
						</label>
					))}
				</fieldset>
				{error && (
					<p className={ui.errorText} role="alert">
						{error}
					</p>
				)}
				<div className={ui.actions}>
					<button type="button" className={ui.btn} onClick={onClose} disabled={submitting}>
						취소
					</button>
					<button type="submit" className={`${ui.btn} ${ui.primary}`} disabled={submitting}>
						{submitting ? "만드는 중..." : "계정 만들기"}
					</button>
				</div>
			</form>
		</Modal>
	);
}
