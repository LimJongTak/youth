import { createContext, useContext, useEffect, useId } from "react";

// 관리자 화면 공용 알림(토스트)·확인창·"저장 안 한 변경사항" 보호 훅.
// 실제 화면은 FeedbackProvider가 그린다.

export interface ConfirmOptions {
	title: string;
	message: string;
	confirmLabel: string;
	cancelLabel?: string;
	/** 삭제처럼 되돌릴 수 없는 작업이면 버튼을 빨간색으로. */
	danger?: boolean;
}

export interface Feedback {
	toast: (message: string, kind?: "success" | "error") => void;
	confirm: (options: ConfirmOptions) => Promise<boolean>;
	/** 저장 안 한 변경사항이 있으면 정말 나갈지 물어본다. 없으면 바로 true. */
	confirmLeave: () => Promise<boolean>;
	setDirty: (key: string, dirty: boolean) => void;
}

export const FeedbackContext = createContext<Feedback | null>(null);

export function useFeedback(): Feedback {
	const ctx = useContext(FeedbackContext);
	if (!ctx) throw new Error("useFeedback must be used within a FeedbackProvider");
	return ctx;
}

/** 편집 화면이 `dirty`인 동안 메뉴 이동·새로고침 시 경고가 뜨게 한다. */
export function useUnsavedChanges(dirty: boolean) {
	const { setDirty } = useFeedback();
	const key = useId();
	useEffect(() => {
		setDirty(key, dirty);
		return () => setDirty(key, false);
	}, [key, dirty, setDirty]);
}
