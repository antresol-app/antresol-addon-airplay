package main

import (
	"regexp"
	"strings"
)

// What an output is, for the icon and the line under its name in the lists.
// OwnTone's API says no more than the protocol (type) and the name the
// device gives itself or its owner gave it (no model, no mDNS record), so
// the kind of device is read from the name; a name that says nothing leaves
// the protocol's default: a speaker for AirPlay, a cast device for Chromecast.
const (
	DeviceSpeaker      = "speaker"       // a speaker (the AirPlay default)
	DeviceSmartSpeaker = "smart-speaker" // a round smart speaker
	DeviceSetTopBox    = "set-top-box"   // a small box that plays to a TV
	DeviceTV           = "tv"            // a television
	DeviceCast         = "cast"          // a cast device (the Chromecast default)
	DeviceComputer     = "computer"      // a laptop or a desktop
	DeviceGroup        = "group"         // several speakers under one name
	DeviceOther        = "other"         // anything else OwnTone lists (a pipe, a sound server)
)

// nameWord matches whole words of a device's name, in any letters (RE2's \b
// knows only ASCII ones, and the names are in the owner's language);
// namePart matches word parts (a stem such as «телевизор» in «телевизора»).
func nameWord(words string) *regexp.Regexp {
	return regexp.MustCompile(`(?i)(?:^|[^\p{L}\p{N}])(?:` + words + `)(?:$|[^\p{L}\p{N}])`)
}

func namePart(parts string) *regexp.Regexp { return regexp.MustCompile(`(?i)(?:` + parts + `)`) }

// Matching data: the words people put in the names of such devices, and the
// names such devices carry by default, in the languages of the app.
var (
	groupName        = nameWord(`group|groups|stereo pair|группа|группы|стереопара`)
	smartSpeakerWord = nameWord(`pod`)
	smartSpeakerName = namePart(`homepod|smart speaker|умная колонка`)
	setTopBoxName    = namePart(`apple ?tv|set-?top|медиаплеер|приставк`)
	tvWord           = nameWord(`tv|тв|телек|телик`)
	tvName           = namePart(`television|телевизор|projector|проектор`)
	computerWord     = nameWord(`mac|pc|пк`)
	computerName     = namePart(`macbook|imac|mac mini|mac studio|laptop|notebook|desktop|ноутбук|компьютер`)
	castSmartName    = namePart(`nest (?:audio|mini|hub)|google home`)
	speakerName      = namePart(`speaker|soundbar|колонк|саундбар|динамик`)
)

// deviceOf is the kind of device an output is, from the protocol (kindOf)
// and the name.
func deviceOf(kind, name string) string {
	if kind == "other" {
		return DeviceOther
	}
	switch {
	case groupName.MatchString(name):
		return DeviceGroup
	case kind == "airplay" && (smartSpeakerWord.MatchString(name) || smartSpeakerName.MatchString(name)):
		return DeviceSmartSpeaker
	case kind == "airplay" && setTopBoxName.MatchString(name):
		return DeviceSetTopBox
	case tvWord.MatchString(name) || tvName.MatchString(name):
		return DeviceTV
	case computerWord.MatchString(name) || computerName.MatchString(name):
		return DeviceComputer
	case kind == "chromecast" && castSmartName.MatchString(name):
		return DeviceSmartSpeaker
	case kind == "chromecast" && speakerName.MatchString(name):
		return DeviceSpeaker
	case kind == "chromecast":
		return DeviceCast
	}
	return DeviceSpeaker
}

// kindOf is the protocol an output speaks: airplay, chromecast or other
// (OwnTone's type is "AirPlay", "AirPlay 2", "Chromecast", "fifo", ...).
func kindOf(outputType string) string {
	t := strings.ToLower(outputType)
	switch {
	case strings.HasPrefix(t, "airplay"):
		return "airplay"
	case strings.HasPrefix(t, "chromecast"):
		return "chromecast"
	}
	return "other"
}
