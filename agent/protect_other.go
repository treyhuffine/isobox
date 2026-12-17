//go:build !linux

package main

import "os/exec"

// Programs only run on Linux (README.md); elsewhere the agent dispatches

func protect() error { return nil }

func start(cmd *exec.Cmd) error { return cmd.Start() }
