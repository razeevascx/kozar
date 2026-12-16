package main

import (
	_ "embed"
	"errors"
	"fmt"
	"io"
	"os"
	"path/filepath"
)

//go:embed guide/SKILL.md
var cliGuide string

func installGuide(local, asJSON bool, w io.Writer) error {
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
	dir := filepath.Join(root, "kozar")
	path := filepath.Join(dir, "SKILL.md")
	if err := os.MkdirAll(root, 0700); err != nil {
		return err
	}
	if err := os.Mkdir(dir, 0700); err != nil {
		if errors.Is(err, os.ErrExist) {
			return fmt.Errorf("skill directory already exists at %s", dir)
		}
		return err
	}
	f, err := os.OpenFile(path, os.O_WRONLY|os.O_CREATE|os.O_EXCL, 0600)
	if err != nil {
		return err
	}
	_, err = f.WriteString(cliGuide)
	if err = errors.Join(err, f.Close()); err != nil {
		return err
	}
	if asJSON {
		return output(w, object{"action": "add", "name": "kozar", "path": path})
	}
	_, err = fmt.Fprintf(w, "Installed kozar at %s\n", clean(path))
	return err
}
