package main

import (
	"net/http"

	"github.com/antresol-app/antresol/addonkit"
)

// enTexts are the English of the Russian texts the routes answer with
// (Russian is the source: a text with no entry here is sent as it is). A
// failure the picker shows (the web part prints the answer's "error") is in
// the language of the profile that asked.
var enTexts = map[string]string{
	"Неверная громкость":          "Invalid volume",
	"Не удалось разобрать запрос": "Couldn’t read the request",
	"Нужен код из четырёх цифр":   "Enter the four-digit code",
	"Сервер не сообщил свой адрес: обновите сервер или задайте ANTRESOL_AIRPLAY_STREAM_URL": "The server did not say its address: update the server or set ANTRESOL_AIRPLAY_STREAM_URL",
	"Очередь не подходит для колонок":                                                       "This queue doesn’t suit the speakers",
	"Нужно войти":                                     "Sign in first",
	"Недоступно в детском профиле":                    "Not available in a kid profile",
	"Служба колонок (OwnTone) не найдена":             "The speaker service (OwnTone) is not found",
	"Колонки уже играют другое":                       "The speakers are already playing something else",
	"OwnTone не пускает расширение: проверьте пароль": "OwnTone refuses the addon: check the password",
	"Колонки не ответили":                             "The speakers did not answer",
	"Слишком большой запрос":                          "The request is too large",
}

// say is the Russian text ru in the language of the request's profile (the
// user header's Lang); the Russian itself when the profile is not known or
// asks for Russian.
func say(r *http.Request, ru string) string {
	if u, ok := addonkit.UserFrom(r); ok && u.Lang == "en" {
		if en, ok := enTexts[ru]; ok {
			return en
		}
	}
	return ru
}

// writeErr answers status with {"error": ru in the profile's language}.
func writeErr(w http.ResponseWriter, r *http.Request, status int, ru string) {
	addonkit.WriteError(w, status, say(r, ru))
}
