package main

import (
	"fmt"
	"os"
	"strings"
	"testing"
)

// A program running as the same user as the agent, as in "once" mode, can't
// open the agent's files or memory, or gain rights. CI runs the tests as an
// ordinary user; as root, the program is nobody, and can't either way.
func TestProgramsCantReachTheAgent(t *testing.T) {
	if err := protect(); err != nil {
		t.Fatal(err)
	}
	defer prctl(prSetDumpable, 1)

	source := fmt.Sprintf(`for file in fd/1 mem environ; do
	if (: </proc/%d/$file) 2>/dev/null; then echo "opened $file"; fi
done
grep NoNewPrivs /proc/self/status`, os.Getpid())
	res := mustRun(t, shell(""), &Request{Source: source}, 0)
	if strings.Contains(res.Stdout, "opened") {
		t.Errorf("the program reached the agent: %+v", res)
	}
	if !strings.Contains(res.Stdout, "NoNewPrivs:\t1") {
		t.Errorf("the program can gain rights: %+v", res)
	}
}
