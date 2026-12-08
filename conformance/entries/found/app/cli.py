import argparse


def count_up(count):
    return list(range(count))


def run_alpha(args):
    if args.count < 0:
        raise ValueError("count must not be negative")
    return count_up(args.count)


def run_beta(args):
    return 2


def main():
    parser = argparse.ArgumentParser()
    sub = parser.add_subparsers(dest="command")
    sub.add_parser("alpha").set_defaults(func=run_alpha)
    beta = sub.add_parser("beta")
    beta.set_defaults(func=run_beta)
    args = parser.parse_args()
    return args.func(args)
