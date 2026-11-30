/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { EmojiPicker } from "./emoji-picker";
import { Logo } from "./logo";

vi.mock("./emoji/emoji", () => ({
  EmojiRoot: () => <div data-testid="emoji-grid">emoji grid</div>,
}));

vi.mock("./icon/icon-root", () => ({
  IconRoot: () => <div data-testid="icon-grid">icon grid</div>,
}));

function ControlledPicker() {
  const [isOpen, setIsOpen] = useState(false);
  return <EmojiPicker isOpen={isOpen} handleToggle={setIsOpen} onChange={vi.fn()} label={<span>Pick emoji</span>} />;
}

describe("EmojiPicker popover", () => {
  it("opens on trigger click and marks the panel as preventing outside click", async () => {
    const user = userEvent.setup();
    render(<ControlledPicker />);
    expect(document.querySelector("[data-prevent-outside-click]")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Pick emoji" }));
    expect(await screen.findByTestId("emoji-grid")).toBeDefined();
    expect(document.querySelector("[data-prevent-outside-click]")).not.toBeNull();
  });

  it("keeps the prevent-outside panel while open and drops it when closed", () => {
    const handleToggle = vi.fn();
    const { rerender } = render(
      <EmojiPicker isOpen handleToggle={handleToggle} onChange={vi.fn()} label={<span>Pick emoji</span>} />
    );
    expect(document.querySelector("[data-prevent-outside-click]")).not.toBeNull();
    rerender(
      <EmojiPicker isOpen={false} handleToggle={handleToggle} onChange={vi.fn()} label={<span>Pick emoji</span>} />
    );
    const panel = document.querySelector("[data-prevent-outside-click]");
    expect(panel == null || panel.hasAttribute("data-closed")).toBe(true);
  });

  it("shows Image tab when onImageUpload is provided and calls onChange with uploaded URL", async () => {
    const user = userEvent.setup();
    const onImageUpload = vi.fn().mockResolvedValue("/api/assets/v2/static/logo-123/");
    const onChange = vi.fn();
    const handleToggle = vi.fn();

    render(
      <EmojiPicker
        isOpen
        handleToggle={handleToggle}
        onChange={onChange}
        onImageUpload={onImageUpload}
        defaultOpen="image"
        label={<span>Pick icon</span>}
      />
    );

    expect(screen.getByRole("tab", { name: "Image" })).toBeDefined();

    const file = new File(["png-bytes"], "logo.png", { type: "image/png" });
    const fileInput = screen.getByLabelText("Upload icon file");
    fireEvent.change(fileInput, { target: { files: [file] } });
    await user.click(screen.getByRole("button", { name: "Upload & Save" }));

    expect(onImageUpload).toHaveBeenCalledWith(file);
    expect(onChange).toHaveBeenCalledWith({
      type: "image",
      value: { url: "/api/assets/v2/static/logo-123/" },
    });
  });

  it("rejects unsupported file types in the Image tab", () => {
    render(
      <EmojiPicker
        isOpen
        handleToggle={vi.fn()}
        onChange={vi.fn()}
        onImageUpload={vi.fn()}
        defaultOpen="image"
        label={<span>Pick icon</span>}
      />
    );

    const invalidFile = new File(["pdf-bytes"], "doc.pdf", { type: "application/pdf" });
    const fileInput = screen.getByLabelText("Upload icon file");
    fireEvent.change(fileInput, { target: { files: [invalidFile] } });

    expect(screen.getByText("Please upload a JPEG, PNG, WebP, or GIF file.")).toBeDefined();
    expect(screen.getByRole("button", { name: "Upload & Save" }).hasAttribute("disabled")).toBe(true);
  });

  it("renders an img element in Logo when in_use is image", () => {
    const { container } = render(
      <Logo
        logo={{
          in_use: "image",
          image: { url: "https://example.com/project-logo.png" },
        }}
        size={24}
      />
    );

    const img = container.querySelector("img");
    expect(img).not.toBeNull();
    expect(img?.getAttribute("src")).toBe("https://example.com/project-logo.png");
  });
});
