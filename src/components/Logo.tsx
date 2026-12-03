type Props = { className?: string; showTagline?: boolean };

export function Logo({ className = "" }: Props) {
  return (
      <span className={`inline-flex items-center ${className}`}>
            <img
                    src="/renovar-logo.png"
                            alt="Renovar BR"
                                    width={1998}
                                            height={615}
                                                    className="h-14 w-auto md:h-16"
                                                          />
                                                              </span>
                                                                );
                                                                }
