package main

import (
	"os/exec"
	"runtime"
	"syscall"
)

const (
	prSetDumpable   = 4
	prSetNoNewPrivs = 38
)

func prctl(option, value uintptr) error {
	if _, _, errno := syscall.RawSyscall6(syscall.SYS_PRCTL, option, value, 0, 0, 0, 0); errno != 0 {
		return errno
	}
	return nil
}

// protect keeps programs out of the agent. Where both run as the same user
// ("once" mode), a program could otherwise open the agent's files under /proc
// and write an answer of its own, or read its memory.
func protect() error { return prctl(prSetDumpable, 0) }

// start starts a command that can't gain rights from a setuid program in the
// image. The setting belongs to a thread, and what it starts inherits it.
func start(cmd *exec.Cmd) error {
	runtime.LockOSThread()
	defer runtime.UnlockOSThread()
	if err := prctl(prSetNoNewPrivs, 1); err != nil {
		return err
	}
	return cmd.Start()
}
