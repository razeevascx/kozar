package main

import (
	"errors"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"strings"
	"unicode"
	"unicode/utf8"

	"gopkg.in/yaml.v3"
)

type skill struct {
	Name        string `json:"name"`
	Description string `json:"description"`
}

func readSkill(path string) (skill, string, error) {
	var item skill
	info, err := os.Lstat(path)
	if err != nil {
		return item, "", err
	}
	if !info.Mode().IsRegular() || info.Size() > 1<<20 {
		return item, "", errors.New("expected a regular SKILL.md up to 1 MiB")
	}
	data, err := os.ReadFile(path)
	if err != nil {
		return item, "", err
	}
	text := strings.ReplaceAll(string(data), "\r\n", "\n")
	header, body, ok := strings.Cut(strings.TrimPrefix(text, "---\n"), "\n---\n")
	if !utf8.Valid(data) || !strings.HasPrefix(text, "---\n") || !ok || strings.TrimSpace(body) == "" || yaml.Unmarshal([]byte(header), &item) != nil || !namePattern.MatchString(item.Name) || !filepath.IsLocal(item.Name) || strings.TrimSpace(item.Description) == "" {
		return item, "", errors.New("expected SKILL.md with YAML name and description followed by instructions")
	}
	return item, string(data), nil
}

func manageSkills(args []string, local bool, w io.Writer) error {
	base, err := os.UserHomeDir()
	if local {
		base, err = os.Getwd()
	}
	if err != nil {
		return err
	}
	root := filepath.Join(base, ".agents", "skills")
	if local {
		for _, path := range []string{filepath.Dir(root), root} {
			if info, err := os.Lstat(path); err == nil && !info.IsDir() {
				return fmt.Errorf("expected a directory at %s", path)
			} else if err != nil && !errors.Is(err, os.ErrNotExist) {
				return err
			}
		}
	}
	_, human := w.(humanWriter)
	if len(args) == 0 {
		return errors.New("see kozar skill --help")
	}
	cmd := args[0]
	if cmd == "list" && len(args) == 1 || cmd == "search" && len(args) == 2 {
		query := ""
		if cmd == "search" {
			query = strings.ToLower(args[1])
		}
		entries, err := os.ReadDir(root)
		if err != nil && !errors.Is(err, os.ErrNotExist) {
			return err
		}
		items := []skill{}
		var rows [][2]string
		for _, e := range entries {
			if !e.IsDir() {
				continue
			}
			item, _, err := readSkill(filepath.Join(root, e.Name(), "SKILL.md"))
			if err != nil || item.Name != e.Name() || !strings.Contains(strings.ToLower(item.Name+" "+item.Description), query) {
				continue
			}
			items = append(items, item)
			rows = append(rows, [2]string{item.Name, item.Description})
		}
		if !human {
			return output(w, items)
		}
		empty := "No skills installed here. Run kozar skill create <name> or kozar skill add <path>."
		if cmd == "search" {
			empty = "No matching skills. Run kozar skill list to see your skills."
		}
		return table(w, "SKILL\tDESCRIPTION", rows, empty)
	}
	if cmd == "path" && len(args) == 1 {
		if !human {
			return output(w, object{"path": root})
		}
		_, err = fmt.Fprintln(w, root)
		return err
	}
	if len(args) != 2 {
		return errors.New("expected a skill name or path. See kozar skill --help")
	}
	name := args[1]
	var content string
	if cmd == "add" {
		source := name
		info, err := os.Stat(source)
		if err != nil {
			return err
		}
		if info.IsDir() {
			source = filepath.Join(source, "SKILL.md")
		}
		item, text, err := readSkill(source)
		if err != nil {
			return err
		}
		name, content = item.Name, text
	}
	if !namePattern.MatchString(name) || !filepath.IsLocal(name) {
		return errors.New("use a skill name with letters, numbers, hyphens or underscores")
	}
	dir := filepath.Join(root, name)
	path := filepath.Join(dir, "SKILL.md")
	if cmd == "create" || cmd == "add" {
		if cmd == "create" {
			content = fmt.Sprintf("---\nname: %q\ndescription: Describe when to use %s.\n---\n\n# %s\n\nWrite your instructions here.\n", name, name, name)
		}
		if err := os.MkdirAll(root, 0700); err != nil {
			return err
		}
		if err := os.Mkdir(dir, 0700); err != nil {
			if errors.Is(err, os.ErrExist) {
				return fmt.Errorf("skill directory %q already exists. Choose another name", name)
			}
			return err
		}
		f, err := os.OpenFile(path, os.O_WRONLY|os.O_CREATE|os.O_EXCL, 0600)
		if err != nil {
			return err
		}
		_, err = f.WriteString(content)
		closeErr := f.Close()
		if err != nil || closeErr != nil {
			return errors.Join(err, closeErr)
		}
	} else {
		info, err := os.Lstat(dir)
		if err != nil || !info.IsDir() {
			return fmt.Errorf("no installed skill named %q. Run kozar skill list", name)
		}
		item, text, err := readSkill(path)
		if err != nil {
			return err
		}
		if item.Name != name {
			return errors.New("skill name does not match its directory")
		}
		switch cmd {
		case "show":
			if !human {
				return output(w, object{"name": name, "content": text, "path": path})
			}
			_, err = fmt.Fprintln(w, strings.Map(func(r rune) rune {
				if unicode.IsControl(r) && r != '\n' && r != '\t' {
					return -1
				}
				return r
			}, text))
			return err
		case "path":
			if !human {
				return output(w, object{"path": path})
			}
			_, err = fmt.Fprintln(w, path)
			return err
		case "remove", "rm":
			if err := os.Remove(path); err != nil {
				return err
			}
			if rest, err := os.ReadDir(dir); err == nil && len(rest) == 0 {
				_ = os.Remove(dir)
			}
			cmd = "remove"
		default:
			return errors.New("unknown skill command. See kozar skill --help")
		}
	}
	if !human {
		return output(w, object{"action": cmd, "name": name, "path": path})
	}
	verb := map[string]string{"create": "Created", "add": "Installed", "remove": "Removed"}[cmd]
	_, err = fmt.Fprintf(w, "%s %s at %s\n", verb, name, clean(path))
	return err
}
