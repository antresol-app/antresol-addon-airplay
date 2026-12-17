package main

import (
	"go/ast"
	"go/parser"
	"go/token"
	"strconv"
	"strings"
	"testing"
	"unicode"
)

// Every Russian text the routes answer with has its English (addon.go: the
// device-name patterns of device.go are matched, never shown).
func TestRussianTextsTranslated(t *testing.T) {
	fset := token.NewFileSet()
	f, err := parser.ParseFile(fset, "addon.go", nil, parser.SkipObjectResolution)
	if err != nil {
		t.Fatal(err)
	}
	seen := 0
	ast.Inspect(f, func(n ast.Node) bool {
		bl, ok := n.(*ast.BasicLit)
		if !ok || bl.Kind != token.STRING {
			return true
		}
		v, err := strconv.Unquote(bl.Value)
		if err != nil || !strings.ContainsFunc(v, func(r rune) bool { return unicode.Is(unicode.Cyrillic, r) }) {
			return true
		}
		seen++
		if _, ok := enTexts[v]; !ok {
			t.Errorf("%s: no English for %q", fset.Position(bl.Pos()), v)
		}
		return true
	})
	if seen == 0 {
		t.Fatal("no Russian texts found in addon.go")
	}
	for ru, en := range enTexts {
		if strings.ContainsFunc(en, func(r rune) bool { return unicode.Is(unicode.Cyrillic, r) }) {
			t.Errorf("%q: the English has Cyrillic: %q", ru, en)
		}
	}
}

// A failure is worded in the language of the profile that asked.
func TestFailuresFollowTheProfileLanguage(t *testing.T) {
	_, _, srv := setup(t)
	for _, c := range []struct{ lang, want string }{
		{"en", `{"error":"Invalid volume"}`},
		{"ru", `{"error":"Неверная громкость"}`},
		{"", `{"error":"Неверная громкость"}`},
	} {
		user := `{"id":1,"uid":"u1","name":"P","isAdmin":true,"isKid":false,"lang":"` + c.lang + `"}`
		code, body := callAs(t, srv, user, "PUT", "/api/outputs/1", `{"volume":101}`)
		if code != 400 || strings.TrimSpace(string(body)) != c.want {
			t.Errorf("lang %q: %d %s, want %s", c.lang, code, body, c.want)
		}
	}
	// a kid profile in English
	kid := `{"id":2,"uid":"k1","name":"K","isAdmin":false,"isKid":true,"lang":"en"}`
	if code, body := callAs(t, srv, kid, "GET", "/api/state", ""); code != 403 || !strings.Contains(string(body), "Not available in a kid profile") {
		t.Errorf("kid: %d %s", code, body)
	}
}
