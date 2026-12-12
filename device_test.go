package main

import (
	"encoding/json"
	"net/http"
	"slices"
	"sort"
	"strings"
	"testing"
)

func TestKindOf(t *testing.T) {
	for in, want := range map[string]string{
		"AirPlay":    "airplay",
		"AirPlay 2":  "airplay",
		"airplay 1":  "airplay",
		"Chromecast": "chromecast",
		"fifo":       "other",
		"":           "other",
		"pipe":       "other",
	} {
		if got := kindOf(in); got != want {
			t.Errorf("kindOf(%q) = %q, want %q", in, got, want)
		}
	}
}

func TestDeviceOf(t *testing.T) {
	for _, c := range []struct {
		kind, name, want string
	}{
		// the protocol's default when the name says nothing
		{"airplay", "Kitchen", DeviceSpeaker},
		{"airplay", "Кухня", DeviceSpeaker},
		{"chromecast", "Kitchen display", DeviceCast},
		{"chromecast", "Колонка на кухне", DeviceSpeaker},
		{"chromecast", "Kitchen speaker", DeviceSpeaker},
		{"chromecast", "Nest Audio в спальне", DeviceSmartSpeaker},
		// what the name says, in both languages
		{"airplay", "Anna’s Mac mini", DeviceComputer},
		{"airplay", "MacBook Pro Анны", DeviceComputer},
		{"airplay", "Ноутбук в кабинете", DeviceComputer},
		{"airplay", "Рабочий компьютер", DeviceComputer},
		{"airplay", "Office PC", DeviceComputer},
		{"airplay", "Living Room HomePod", DeviceSmartSpeaker},
		{"airplay", "Умная колонка в прихожей", DeviceSmartSpeaker},
		{"airplay", "Bedroom pod", DeviceSmartSpeaker},
		{"airplay", "Apple TV Гостиная", DeviceSetTopBox},
		{"airplay", "Приставка в спальне", DeviceSetTopBox},
		{"airplay", "TV в гостиной", DeviceTV},
		{"airplay", "Bedroom TV", DeviceTV},
		{"chromecast", "Телевизор в детской", DeviceTV},
		{"chromecast", "Телевизора в детской", DeviceTV},
		{"chromecast", "ТВ в кабинете", DeviceTV},
		{"chromecast", "Living room tv", DeviceTV},
		{"airplay", "Вся квартира (группа)", DeviceGroup},
		{"chromecast", "Downstairs speaker group", DeviceGroup},
		// a group wins over the words of what it holds
		{"chromecast", "TV и колонки: группа", DeviceGroup},
		// words that only contain a short name's letters are not it
		{"airplay", "Kitchen Macaron", DeviceSpeaker},
		{"airplay", "Podcast room", DeviceSpeaker},
		{"airplay", "Spectrum", DeviceSpeaker},
		{"airplay", "Station", DeviceSpeaker},
		{"chromecast", "Статус", DeviceCast},
		// the Apple-only kinds are not read out of another protocol's names
		{"chromecast", "HomePod of a friend", DeviceCast},
		{"chromecast", "Apple Tv", DeviceTV},
		// nothing of the home network
		{"other", "TV pipe", DeviceOther},
	} {
		if got := deviceOf(c.kind, c.name); got != c.want {
			t.Errorf("deviceOf(%q, %q) = %q, want %q", c.kind, c.name, got, c.want)
		}
	}
}

func TestOutputView(t *testing.T) {
	for _, c := range []struct {
		in   Output
		want OutputView
		ok   bool
	}{
		{Output{ID: "1", Name: "Kitchen", Type: "AirPlay 2", Selected: true, Volume: 35},
			OutputView{ID: "1", Name: "Kitchen", Kind: "airplay", Device: DeviceSpeaker, Type: "AirPlay 2", Selected: true, Volume: 35}, true},
		{Output{ID: "2", Name: "Lounge", Type: "Chromecast", NeedsAuthKey: true},
			OutputView{ID: "2", Name: "Lounge", Kind: "chromecast", Device: DeviceCast, Type: "Chromecast", NeedsPin: true}, true},
		{Output{ID: "3", Name: "Study", Type: "AirPlay", RequiresAuth: true},
			OutputView{ID: "3", Name: "Study", Kind: "airplay", Device: DeviceSpeaker, Type: "AirPlay", NeedsPin: true}, true},
		{Output{ID: "4", Name: "Hall", Type: "AirPlay", HasPassword: true},
			OutputView{ID: "4", Name: "Hall", Kind: "airplay", Device: DeviceSpeaker, Type: "AirPlay", Locked: true}, true},
		{Output{ID: "5", Name: "Pipe", Type: "fifo"}, OutputView{ID: "5", Name: "Pipe", Kind: "other", Device: DeviceOther, Type: "fifo"}, true},
		// OwnTone's own sound card or sound server
		{Output{ID: "0", Name: "Computer", Type: "ALSA"}, OutputView{}, false},
		{Output{ID: "6", Name: "Computer", Type: "Pulseaudio"}, OutputView{}, false},
	} {
		got, ok := outputView(c.in)
		if ok != c.ok || got != c.want {
			t.Errorf("outputView(%+v) = %+v, %v; want %+v, %v", c.in, got, ok, c.want, c.ok)
		}
	}
}

// The JSON of an output is what the web part's Output type (web/src/outputs.ts)
// reads: a change of a key breaks the settings list and the picker.
func TestOutputViewJSON(t *testing.T) {
	v, _ := outputView(Output{ID: "7", Name: "Лаундж", Type: "AirPlay 2", Selected: true, Volume: 20, NeedsAuthKey: true, HasPassword: true})
	b, err := json.Marshal(v)
	if err != nil {
		t.Fatal(err)
	}
	var m map[string]any
	if err := json.Unmarshal(b, &m); err != nil {
		t.Fatal(err)
	}
	keys := []string{}
	for k := range m {
		keys = append(keys, k)
	}
	sort.Strings(keys)
	if got, want := strings.Join(keys, ","), "device,id,kind,locked,name,needsPin,selected,type,volume"; got != want {
		t.Errorf("keys %s, want %s", got, want)
	}
	if m["device"] != DeviceSpeaker || m["kind"] != "airplay" || m["type"] != "AirPlay 2" || m["volume"] != float64(20) || m["selected"] != true || m["needsPin"] != true || m["locked"] != true {
		t.Errorf("values %v", m)
	}
	// the flags a device does not have are left out, not false
	plain, _ := outputView(Output{ID: "8", Name: "Plain", Type: "AirPlay"})
	b, _ = json.Marshal(plain)
	if strings.Contains(string(b), "needsPin") || strings.Contains(string(b), "locked") {
		t.Errorf("flags of a plain device: %s", b)
	}
}

// GET /api/state lists the speakers with their device kinds, and nothing of OwnTone's own sound card.
func TestStateOutputsHaveDevices(t *testing.T) {
	f, _, srv := setup(t)
	f.mu.Lock()
	f.outputs = append(f.outputs,
		Output{ID: "4", Name: "Anna’s Mac mini", Type: "AirPlay 2"},
		Output{ID: "5", Name: "Вся квартира (группа)", Type: "Chromecast"})
	f.mu.Unlock()
	code, body := call(t, srv, "u1", "GET", "/api/state", nil)
	if code != http.StatusOK {
		t.Fatalf("%d %s", code, body)
	}
	var st State
	if err := json.Unmarshal(body, &st); err != nil {
		t.Fatal(err)
	}
	got := []string{}
	for _, o := range st.Outputs {
		got = append(got, o.Name+":"+o.Kind+":"+o.Device)
	}
	want := []string{
		"Living room:airplay:speaker",
		"Shelf:airplay:speaker",
		"TV:chromecast:tv",
		"Anna’s Mac mini:airplay:computer",
		"Вся квартира (группа):chromecast:group",
	}
	if !slices.Equal(got, want) {
		t.Errorf("outputs %v, want %v", got, want)
	}
}
